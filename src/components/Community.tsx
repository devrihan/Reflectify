import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EXAMPLES, MAX_LENGTH, REPORT_REASONS, screenPost, SUPPORTS, TOPICS, type Member, type Post } from '../lib/community';
import { ago, community, CommunityError } from '../lib/communityApi';
import { JoinCard, Membership, NewCode } from './Membership';

const GROUPS = [
  { name: '7 Cups', about: 'Free chat with trained volunteer listeners.', href: 'https://www.7cups.com/' },
  { name: 'DBSA support groups', about: 'Online peer groups for depression and bipolar disorder.', href: 'https://www.dbsalliance.org/support/' },
  { name: 'r/KindVoice', about: 'A Reddit community for people who need someone to talk to.', href: 'https://www.reddit.com/r/KindVoice/' },
  { name: 'Support group directory', about: 'Find groups by topic.', href: 'https://mentalhealthsupportgroups.org/' },
];

export default function Community({ onCrisis }: { onCrisis: () => void }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [filter, setFilter] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [member, setMember] = useState<Member | null>(null);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [cheered, setCheered] = useState<Record<string, string | null>>({});
  const [reporting, setReporting] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [session, wall] = await Promise.all([
        community<{ member: Member | null }>('session'),
        community<{ posts: Post[]; shared: boolean }>('list'),
      ]);
      setMember(session.member);
      setPosts(wall.posts);
      setShared(wall.shared);
      setLoadError(null);
    } catch (problem) {
      setLoadError((problem as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (action: string, details: object) => {
    setError(null);
    try {
      await community(action, details);
      await load();
      return true;
    } catch (problem) {
      setError((problem as Error).message);
      if (problem instanceof CommunityError && problem.crisis) onCrisis();
      return false;
    }
  };

  const share = async (event: FormEvent) => {
    event.preventDefault();
    const problem = screenPost(text);
    setError(problem?.reason ?? null);
    if (problem?.crisis) onCrisis();
    if (problem) return;
    setBusy(true);
    if (await act('post', { text, topic })) {
      setText('');
      setFilter(null);
    }
    setBusy(false);
  };

  const report = async (id: string, reason: string) => {
    setReporting(null);
    await act('report', { id, reason });
    if (reason === REPORT_REASONS[0]) onCrisis();
  };

  const visible = posts?.filter((post) => !filter || post.topic === filter);
  const examples = posts && !shared ? EXAMPLES.filter((post) => !filter || post.topic === filter) : [];

  return (
    <>
      <header className="on-dark bg-accent text-white">
        <div className="page py-14">
          <h1 className="title max-w-4xl">You're not the only one</h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">
            {shared || !posts
              ? "Share what's on your mind without a name. People can answer only with kind, ready-made replies, so nobody gets a cruel one."
              : "Put what's on your mind into words, without a name. Only you can see your posts, and they're deleted after 24 hours."}
          </p>
        </div>
      </header>

      <div className="page grid gap-12 py-12 lg:grid-cols-[2fr_1fr]">
        <section aria-label="Community wall">
          {newCode && <NewCode code={newCode} onDone={() => setNewCode(null)} />}
          {posts && !member && (
            <JoinCard
              shared={shared}
              onJoined={(joined, code) => {
                setMember(joined);
                setNewCode(code);
                void load();
              }}
            />
          )}
          {member?.banned && (
            <p className="rounded-3xl bg-surface p-5 sm:p-7">
              This account can no longer take part here. You can still read, and the helplines are always open to you.
            </p>
          )}
          {member && !member.banned && (
          <form onSubmit={share} className="rounded-3xl bg-surface p-5 sm:p-7">
            <label htmlFor="post" className="text-2xl font-semibold tracking-tight">
              What's on your mind?
            </label>
            <textarea
              id="post"
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={MAX_LENGTH}
              rows={3}
              placeholder="Lately I've been feeling…"
              className="field mt-3 w-full resize-none"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <select value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Topic" className="field py-2">
                {TOPICS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <span className="text-sm text-soft">
                {text.length} of {MAX_LENGTH}
              </span>
              <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary ml-auto">
                {busy ? 'Posting…' : shared ? 'Share anonymously' : 'Post'}
              </button>
            </div>
            <p className="mt-3 text-sm text-soft">
              {shared ? 'Everyone here can read this.' : 'Only you can see this, for 24 hours.'} Leave out names and anything that could
              identify you.
            </p>
          </form>
          )}
          {error && (
            <p role="alert" className="mt-4 font-medium text-help">
              {error}
            </p>
          )}

          {loadError ? (
            <p role="alert" className="mt-8">
              {loadError}
            </p>
          ) : (
            <>
              <div className="my-8 flex flex-wrap gap-2">
                {TOPICS.map((name) => (
                  <button key={name} onClick={() => setFilter(filter === name ? null : name)} aria-pressed={filter === name} className="chip">
                    {name}
                  </button>
                ))}
              </div>
              <ul className="space-y-4">
                {visible?.map((post) => (
                  <li key={post.id} className="rounded-3xl bg-surface p-5 sm:p-7">
                    <div className="flex justify-between gap-4 text-sm text-soft">
                      <span>
                        {post.topic}, {ago(post.createdAt)}
                      </span>
                      {post.mine ? (
                        <button onClick={() => act('delete', { id: post.id })} className="link">
                          Delete my post
                        </button>
                      ) : (
                        member &&
                        !member.banned && (
                          <button
                            onClick={() => setReporting(reporting === post.id ? null : post.id)}
                            aria-expanded={reporting === post.id}
                            className="link"
                          >
                            Report
                          </button>
                        )
                      )}
                    </div>
                    <p className="my-4 whitespace-pre-wrap break-words text-xl leading-snug">{post.text}</p>
                    {reporting === post.id && (
                      <div className="mb-4 rounded-2xl bg-ground p-4">
                        <p className="mb-2 font-medium">What's wrong with it?</p>
                        <div className="flex flex-wrap gap-2">
                          {REPORT_REASONS.map((reason) => (
                            <button key={reason} onClick={() => report(post.id, reason)} className="chip">
                              {reason}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {post.held && (
                      <p className="mb-4 rounded-2xl bg-ground p-4">
                        Only you can see this while a moderator checks it. If things feel heavy,{' '}
                        <a href="#help" className="link">
                          talk to someone now
                        </a>
                        .
                      </p>
                    )}
                    {shared && <div className="flex flex-wrap gap-2">
                      {SUPPORTS.map(({ id, label }) => (
                        <button key={id} onClick={() => act('support', { id: post.id, kind: post.given === id ? null : id })}
                          disabled={!member || member.banned || post.held}
                          aria-pressed={post.given === id}
                          className="chip disabled:cursor-default disabled:hover:border-ink/40">
                          {label}
                          {post.support[id] > 0 && ` (${post.support[id]})`}
                        </button>
                      ))}
                    </div>}
                  </li>
                ))}
                {examples.map((post) => (
                  <li key={post.id} className="rounded-3xl bg-surface p-5 sm:p-7">
                    <p className="text-sm text-soft">{post.topic}, example post</p>
                    <p className="my-4 text-xl leading-snug">{post.text}</p>
                    <div className="flex flex-wrap gap-2">
                      {SUPPORTS.map(({ id, label }) => (
                        <button
                          key={id}
                          onClick={() => setCheered({ ...cheered, [post.id]: cheered[post.id] === id ? null : id })}
                          aria-pressed={cheered[post.id] === id}
                          className="chip"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {visible?.length === 0 && examples.length === 0 && (
                <p className="text-lg text-soft">
                  {filter ? `Nothing about ${filter.toLowerCase()} yet.` : 'Nobody has posted yet. Yours could be the first.'}
                </p>
              )}
            </>
          )}
        </section>

        <div className="self-start">
        {shared && member?.moderator && (
          <a href="#moderate" className="btn btn-primary mb-4 w-full">
            Review reported posts
          </a>
        )}
        <aside className="rounded-3xl bg-violet p-6">
          <h2 className="text-2xl">Talk with a group</h2>
          <p className="mt-2">Other communities where you can have a real conversation. They have their own rules.</p>
          <ul className="mt-4 divide-y divide-ink/25">
            {GROUPS.map((group) => (
              <li key={group.name} className="py-3">
                <a href={group.href} target="_blank" rel="noopener noreferrer" className="link text-lg font-semibold">
                  {group.name}
                </a>
                <p>{group.about}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-ink/25 pt-4">
            In crisis?{' '}
            <a href="#help" className="link font-medium">
              Talk to a person now
            </a>
          </p>
        </aside>
        {member && (
          <Membership
            member={member}
            onLeft={() => {
              setNewCode(null);
              void load();
            }}
          />
        )}
        </div>
      </div>
    </>
  );
}
