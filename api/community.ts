import { createHash, randomBytes } from 'node:crypto';
import { DECISIONS, REPORT_REASONS, screenPost, SUPPORTS, TOPICS } from '../src/lib/community.js';
import { database, type Database } from './_db.js';
import { json, sameSite } from './_gemini.js';

const COOKIE = 'reflectify_member';
const YEAR = 60 * 60 * 24 * 365;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const CODE = /^[0-9a-f]{32}$/;

const POSTS_PER_HOUR = 5;
const REPORTS_PER_DAY = 20;
const JOINS_PER_HOUR = 5;
/** Once a moderator has approved a post, it takes this many new reports to hide it again. */
const REPORTS_AFTER_REVIEW = 3;

/**
 * Unless COMMUNITY_SHARED is true, people see only their own posts, which are deleted after a day.
 * Strangers' posts need someone to moderate them.
 */
const shared = () => process.env.COMMUNITY_SHARED === 'true';

interface Member {
  id: string;
  moderator: boolean;
  banned: boolean;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

function fail(error: string, status: number, extra: object = {}) {
  return json({ error, ...extra }, status);
}

function withCookie(response: Response, request: Request, value: string) {
  const secure = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  response.headers.set(
    'Set-Cookie',
    `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${value ? YEAR : 0}${secure ? '; Secure' : ''}`
  );
  return response;
}

async function findMember(db: Database, code: string): Promise<Member | null> {
  if (!CODE.test(code)) return null;
  const { rows } = await db.query<Member>(
    'select id, moderator, banned_at is not null as banned from reflectify.members where key_hash = $1',
    [sha256(code)]
  );
  return rows[0] ?? null;
}

async function join(db: Database, request: Request): Promise<Response> {
  // Scrambled with a server secret and the date, so the address cannot be read back.
  const address = request.headers.get('x-real-ip') ?? 'unknown';
  const source = sha256(`${process.env.DATABASE_URL ?? ''}|${new Date().toISOString().slice(0, 10)}|${address}`);
  await db.query("delete from reflectify.joins where created_at < now() - interval '1 day'");
  const { rows } = await db.query(
    `insert into reflectify.joins (source)
     select $1::text where (select count(*) from reflectify.joins where source = $1::text and created_at > now() - interval '1 hour') < $2
     returning source`,
    [source, JOINS_PER_HOUR]
  );
  if (!rows.length) return fail('Too many people joined from here just now. Please try again in an hour.', 429);
  const code = randomBytes(16).toString('hex');
  const created = await db.query<Member>(
    'insert into reflectify.members (key_hash) values ($1) returning id, moderator, false as banned',
    [sha256(code)]
  );
  return withCookie(json({ member: created.rows[0], code }), request, code);
}

async function list(db: Database, member: Member | null) {
  if (!shared()) await db.query("delete from reflectify.posts where created_at < now() - interval '1 day'");
  const { rows } = await db.query(
    `select p.id, p.topic, p.body as text, p.created_at as "createdAt", p.status = 'held' as held,
            p.member_id = $1::uuid as mine,
            (select s.kind from reflectify.support s where s.post_id = p.id and s.member_id = $1::uuid) as given,
            coalesce((select json_object_agg(kind, n) from
              (select kind, count(*)::int as n from reflectify.support where post_id = p.id group by kind) t), '{}') as support
     from reflectify.posts p
     where (p.status = 'visible' and ($2::boolean or p.member_id = $1::uuid)) or (p.status = 'held' and p.member_id = $1::uuid)
     order by p.created_at desc limit 100`,
    [member?.id ?? null, shared()]
  );
  return json({ shared: shared(), posts: rows.map((row) => ({ ...(row as object), mine: (row as { mine: boolean | null }).mine === true })) });
}

async function moderate(db: Database, member: Member, body: Record<string, unknown>): Promise<Response> {
  if (!member.moderator) return fail('Only moderators can do that.', 403);
  if (body.action === 'queue') {
    const { rows } = await db.query(
      `select p.id, p.topic, p.body as text, p.created_at as "createdAt",
              (select json_agg(r.reason order by r.created_at) from reflectify.reports r where r.post_id = p.id) as reasons,
              (select count(*)::int from reflectify.posts o where o.member_id = p.member_id and o.status = 'removed') as "removedBefore"
       from reflectify.posts p where p.status = 'held' order by p.created_at`
    );
    return json({ posts: rows });
  }
  if (!DECISIONS.includes(body.decision as (typeof DECISIONS)[number])) return fail('Request not understood.', 400);
  // One statement, so the post, the ban and the record always change together.
  const { rows } = await db.query(
    `with changed as (
       update reflectify.posts set status = case when $2::text = 'approve' then 'visible' else 'removed' end, reviewed_at = now()
       where id = $1::uuid and status = 'held' returning id, member_id
     ), banned as (
       update reflectify.members m set banned_at = now() from changed where $2::text = 'ban' and m.id = changed.member_id returning m.id
     ), others as (
       update reflectify.posts p set status = 'removed', reviewed_at = now() from changed
       where $2::text = 'ban' and p.member_id = changed.member_id and p.id <> changed.id returning p.id
     )
     insert into reflectify.decisions (moderator_id, post_id, decision) select $3::uuid, id, $2::text from changed returning id`,
    [body.id, body.decision, member.id]
  );
  return rows.length ? json({ ok: true }) : fail('Someone already reviewed that post.', 404);
}

async function handle(db: Database, request: Request, body: Record<string, unknown>): Promise<Response> {
  const cookie = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{32})`))?.[1] ?? '';
  const member = await findMember(db, cookie);

  switch (body.action) {
    case 'session':
      return json({ member });
    case 'list':
      return list(db, member);
    case 'join':
      return member ? json({ member }) : join(db, request);
    case 'signin': {
      const code = typeof body.code === 'string' ? body.code.replace(/[^0-9a-f]/gi, '').toLowerCase() : '';
      const found = await findMember(db, code);
      return found ? withCookie(json({ member: found }), request, code) : fail('That code was not recognised.', 404);
    }
    case 'signout':
      return withCookie(json({ ok: true }), request, '');
  }

  if (!member) return fail('Join the community first.', 401);
  if (body.action === 'leave') {
    // A ban has to outlive the account, so a banned member keeps an empty record.
    await db.query(
      member.banned ? 'delete from reflectify.posts where member_id = $1' : 'delete from reflectify.members where id = $1',
      [member.id]
    );
    return withCookie(json({ ok: true }), request, '');
  }
  if (member.banned) return fail('This account can no longer take part in the community.', 403);

  if (body.action === 'post') {
    if (typeof body.text !== 'string' || !TOPICS.includes(body.topic as string)) return fail('Request not understood.', 400);
    const problem = screenPost(body.text);
    if (problem) return fail(problem.reason, 422, { crisis: problem.crisis });
    const { rows } = await db.query(
      `insert into reflectify.posts (member_id, topic, body)
       select $1::uuid, $2::text, $3::text
       where (select count(*) from reflectify.posts where member_id = $1::uuid and created_at > now() - interval '1 hour') < $4
       returning id`,
      [member.id, body.topic, body.text.trim(), POSTS_PER_HOUR]
    );
    return rows.length ? json({ ok: true }) : fail('That is a lot of posts in one hour. Take a break and come back later.', 429);
  }

  if (body.action === 'queue') return moderate(db, member, body);
  if (typeof body.id !== 'string' || !UUID.test(body.id)) return fail('Request not understood.', 400);

  switch (body.action) {
    case 'support': {
      if (body.kind === null) {
        await db.query('delete from reflectify.support where post_id = $1 and member_id = $2', [body.id, member.id]);
        return json({ ok: true });
      }
      if (!SUPPORTS.some((support) => support.id === body.kind)) return fail('Request not understood.', 400);
      const { rows } = await db.query(
        `insert into reflectify.support (post_id, member_id, kind)
         select id, $2::uuid, $3::text from reflectify.posts where id = $1::uuid and status = 'visible'
         on conflict (post_id, member_id) do update set kind = excluded.kind returning kind`,
        [body.id, member.id, body.kind]
      );
      return rows.length ? json({ ok: true }) : fail('That post is no longer there.', 404);
    }
    case 'report': {
      if (!REPORT_REASONS.includes(body.reason as string)) return fail('Request not understood.', 400);
      // The count cannot see the row being added in the same statement, hence the + 1.
      await db.query(
        `with added as (
           insert into reflectify.reports (post_id, member_id, reason)
           select id, $2::uuid, $3::text from reflectify.posts
           where id = $1::uuid and status = 'visible' and member_id <> $2::uuid
             and (select count(*) from reflectify.reports where member_id = $2::uuid and created_at > now() - interval '1 day') < $4
           on conflict do nothing returning post_id
         )
         update reflectify.posts p set status = 'held' from added
         where p.id = added.post_id and (p.reviewed_at is null or
           (select count(*) from reflectify.reports r where r.post_id = p.id and r.created_at > p.reviewed_at) + 1 >= $5)`,
        [body.id, member.id, body.reason, REPORTS_PER_DAY, REPORTS_AFTER_REVIEW]
      );
      return json({ ok: true });
    }
    case 'delete': {
      const { rows } = await db.query('delete from reflectify.posts where id = $1 and member_id = $2 returning id', [body.id, member.id]);
      return rows.length ? json({ ok: true }) : fail('That post is no longer there.', 404);
    }
    case 'decide':
      return moderate(db, member, body);
  }
  return fail('Request not understood.', 400);
}

export async function POST(request: Request): Promise<Response> {
  if (!sameSite(request)) return fail('Request not allowed.', 403);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') return fail('Request not understood.', 400);
  try {
    const db = await database();
    if (!db) return fail('The community is not open on this site yet.', 503);
    return await handle(db, request, body);
  } catch (error) {
    console.error('Community request failed', error);
    return fail('The community is unavailable right now. Please try again.', 500);
  }
}
