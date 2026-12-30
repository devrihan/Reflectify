import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import type { Database } from '../api/_db';
import { POST } from '../api/community';

// The website's calls go through its restricted login, everything else through the owner's.
// Uses an in-memory Postgres, or a real one that is already set up when TEST_DATABASE_URL is set.
let db: Database;
before(async () => {
  const { TEST_DATABASE_URL, TEST_OWNER_URL, TEST_CA_FILE } = process.env;
  let site: Database;
  if (TEST_DATABASE_URL && TEST_OWNER_URL) {
    const connect = (connectionString: string) =>
      new pg.Pool({
        connectionString,
        max: 3,
        allowExitOnIdle: true,
        ...(TEST_CA_FILE ? { ssl: { ca: readFileSync(TEST_CA_FILE, 'utf8') } } : {}),
      }) as unknown as Database;
    db = connect(TEST_OWNER_URL);
    site = connect(TEST_DATABASE_URL);
  } else {
    const local = await PGlite.create();
    const schema = readFileSync('db/community.sql', 'utf8');
    await local.exec(schema);
    await local.exec(schema); // running it twice must be harmless
    await local.exec('create role reflectify_app');
    await local.exec(readFileSync('db/app-login.sql', 'utf8'));
    db = local;
    site = {
      query: <T>(sql: string, params?: unknown[]) =>
        local.transaction(async (tx) => {
          await tx.exec('set local role reflectify_app');
          return tx.query<T>(sql, params);
        }),
    };
  }
  delete process.env.DATABASE_URL;
  process.env.COMMUNITY_SHARED = 'true';
  globalThis.localCommunityDb = Promise.resolve(site);
});

test('the website login cannot make moderators or rewrite history', async () => {
  const site = await globalThis.localCommunityDb!;
  for (const sql of [
    'update reflectify.members set moderator = true',
    "insert into reflectify.members (key_hash, moderator) values ('x', true)",
    "update reflectify.posts set body = 'x'",
    'delete from reflectify.decisions',
    'create table reflectify.extra (id int)',
  ])
    await assert.rejects(site.query(sql), /permission denied/, sql);
});

let network = 0;
class Person {
  cookie = '';
  id = '';
  code = '';
  constructor(readonly ip = `10.0.0.${network++}`) {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async send(action: string, details: object = {}, origin = 'http://site.test'): Promise<{ status: number; body: any; setCookie: string }> {
    const response = await POST(
      new Request('http://site.test/api/community', {
        method: 'POST',
        headers: { host: 'site.test', origin, cookie: this.cookie, 'x-real-ip': this.ip },
        body: JSON.stringify({ action, ...details }),
      })
    );
    const setCookie = response.headers.get('set-cookie') ?? '';
    if (setCookie) this.cookie = setCookie.split(';')[0];
    return { status: response.status, body: await response.json(), setCookie };
  }
  async join() {
    const { body } = await this.send('join');
    this.id = body.member.id;
    this.code = body.code;
    return this;
  }
  async write(text: string) {
    assert.equal((await this.send('post', { topic: 'Anxiety', text })).status, 200);
    return (await this.posts()).find((post) => post.text === text)!.id;
  }
  async posts(): Promise<{ id: string; text: string; mine: boolean; held: boolean; given: string | null; support: Record<string, number> }[]> {
    return (await this.send('list')).body.posts;
  }
}
const REASON = 'Spam or selling';

test('joining, signing back in and leaving', async () => {
  const person = new Person();
  assert.equal((await person.send('post', { topic: 'Anxiety', text: 'hello' })).status, 401);
  const joined = await person.send('join');
  assert.match(joined.setCookie, /HttpOnly; SameSite=Strict/);
  const { rows } = await db.query<{ key_hash: string }>('select key_hash from reflectify.members where id = $1', [joined.body.member.id]);
  assert.ok(!rows[0].key_hash.includes(joined.body.code));

  const elsewhere = new Person();
  assert.equal((await elsewhere.send('signin', { code: 'f'.repeat(32) })).status, 404);
  const pretty = joined.body.code.match(/.{4}/g).join('-').toUpperCase();
  assert.equal((await elsewhere.send('signin', { code: pretty })).body.member.id, joined.body.member.id);

  const post = await person.write('Leaving soon');
  await elsewhere.send('leave');
  assert.ok(!(await new Person().posts()).some((item) => item.id === post));
  assert.equal((await person.send('session')).body.member, null);
});

test('other websites, unsafe text and floods are refused', async () => {
  const person = await new Person().join();
  assert.equal((await person.send('list', {}, 'http://evil.test')).status, 403);
  const risky = await person.send('post', { topic: 'Anxiety', text: 'I want to die' });
  assert.deepEqual([risky.status, risky.body.crisis], [422, true]);
  assert.equal((await person.send('post', { topic: 'Nope', text: 'hi' })).status, 400);
  assert.equal((await person.send('delete', { id: "1'; drop table x" })).status, 400);
  for (let i = 0; i < 5; i++) await person.write(`Flood ${i}`);
  assert.equal((await person.send('post', { topic: 'Anxiety', text: 'Flood 6' })).status, 429);

  for (let i = 0; i < 5; i++) assert.equal((await new Person('10.9.9.9').send('join')).status, 200);
  assert.equal((await new Person('10.9.9.9').send('join')).status, 429);
});

test('one kind reply each, and only authors delete', async () => {
  const [author, reader] = [await new Person().join(), await new Person().join()];
  const id = await author.write('Exams are close');
  await reader.send('support', { id, kind: 'strength' });
  await reader.send('support', { id, kind: 'proud' });
  const seen = (await reader.posts()).find((post) => post.id === id)!;
  assert.deepEqual([seen.support, seen.given, seen.mine], [{ proud: 1 }, 'proud', false]);
  assert.ok(!JSON.stringify(seen).includes(author.id));
  await reader.send('support', { id, kind: null });
  assert.deepEqual((await reader.posts()).find((post) => post.id === id)!.support, {});
  assert.equal((await reader.send('delete', { id })).status, 404);
  assert.equal((await author.send('delete', { id })).status, 200);
});

test('reports hide a post until a moderator decides', async () => {
  const [author, reader, moderator] = [await new Person().join(), await new Person().join(), await new Person().join()];
  await db.query('update reflectify.members set moderator = true where id = $1', [moderator.id]);
  const id = await author.write('Is this okay to share');
  const visible = async (who: Person) => (await who.posts()).find((post) => post.id === id);

  await author.send('report', { id, reason: REASON });
  assert.ok(await visible(reader), 'authors cannot report themselves');
  await reader.send('report', { id, reason: REASON });
  assert.equal(await visible(reader), undefined);
  assert.equal((await visible(author))!.held, true);
  assert.equal((await reader.send('queue')).status, 403);
  assert.equal((await reader.send('decide', { id, decision: 'approve' })).status, 403);

  const queued = (await moderator.send('queue')).body.posts.find((post: { id: string }) => post.id === id);
  assert.deepEqual(queued.reasons, [REASON]);
  assert.ok(!JSON.stringify(queued).includes(author.id));
  assert.equal((await moderator.send('decide', { id, decision: 'approve' })).status, 200);
  assert.equal((await moderator.send('decide', { id, decision: 'remove' })).status, 404);

  for (const expected of [true, true, false]) {
    await (await new Person().join()).send('report', { id, reason: REASON });
    assert.equal(!!(await visible(reader)), expected, 'approved posts need three new reports');
  }
});

test('a ban removes every post and cannot be escaped by leaving', async () => {
  const [author, reader, moderator] = [await new Person().join(), await new Person().join(), await new Person().join()];
  await db.query('update reflectify.members set moderator = true where id = $1', [moderator.id]);
  const first = await author.write('First of two');
  await author.write('Second of two');
  await reader.send('report', { id: first, reason: REASON });
  assert.equal((await moderator.send('decide', { id: first, decision: 'ban' })).status, 200);
  assert.ok(!(await reader.posts()).some((post) => /of two/.test(post.text)));
  assert.equal((await author.send('post', { topic: 'Anxiety', text: 'Back again' })).status, 403);
  await author.send('leave');
  assert.equal((await author.send('signin', { code: author.code })).body.member.banned, true);
  const { rows } = await db.query<{ decision: string }>('select decision from reflectify.decisions where post_id = $1', [first]);
  assert.deepEqual(rows, [{ decision: 'ban' }]);
});

test('without sharing, posts are private and gone after a day', async () => {
  delete process.env.COMMUNITY_SHARED;
  try {
    const [author, reader] = [await new Person().join(), await new Person().join()];
    const id = await author.write('Only for me');
    assert.equal((await reader.posts()).length, 0);
    assert.equal((await new Person().posts()).length, 0);
    await db.query("update reflectify.posts set created_at = now() - interval '25 hours' where id = $1", [id]);
    assert.equal((await author.posts()).length, 0);
    assert.equal((await db.query('select id from reflectify.posts where id = $1', [id])).rows.length, 0);
  } finally {
    process.env.COMMUNITY_SHARED = 'true';
  }
});
