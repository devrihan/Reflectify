import { useCallback, useEffect, useState } from 'react';
import type { DECISIONS, QueuedPost } from '../lib/community';
import { ago, community } from '../lib/communityApi';

export default function Moderate() {
  const [posts, setPosts] = useState<QueuedPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [banning, setBanning] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPosts((await community<{ posts: QueuedPost[] }>('queue')).posts);
    } catch (problem) {
      setPosts(null);
      setError((problem as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (id: string, decision: (typeof DECISIONS)[number]) => {
    setError(null);
    setBanning(null);
    try {
      await community('decide', { id, decision });
    } catch (problem) {
      setError((problem as Error).message);
    }
    await load();
  };

  return (
    <div className="page max-w-4xl py-14">
      <a href="#community" className="link">
        Community
      </a>
      <h1 className="title mt-6">Posts to review</h1>
      <p className="mt-4 text-lg">
        These are hidden from everyone but the person who wrote them. Approving one brings it back.
      </p>
      {error && <p role="alert" className="mt-6 font-medium text-help">{error}</p>}
      {posts?.length === 0 && <p className="mt-8 text-lg text-soft">Nothing is waiting. You're up to date.</p>}
      <ul className="mt-8 space-y-4">
        {posts?.map((post) => (
          <li key={post.id} className="rounded-3xl bg-surface p-5 sm:p-7">
            <p className="text-sm text-soft">
              {post.topic}, {ago(post.createdAt)}
              {post.removedBefore > 0 && `. ${post.removedBefore} earlier removed`}
            </p>
            <p className="my-4 whitespace-pre-wrap break-words text-xl leading-snug">{post.text}</p>
            <p className="font-medium">Reported for</p>
            <ul className="list-disc pl-5">
              {(post.reasons ?? []).map((reason, index) => (
                <li key={index}>{reason}</li>
              ))}
            </ul>
            {banning === post.id ? (
              <div className="mt-5">
                <p>This removes all of this member's posts and stops them from taking part again.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => decide(post.id, 'ban')} className="btn btn-help">
                    Ban member
                  </button>
                  <button onClick={() => setBanning(null)} className="btn btn-quiet">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={() => decide(post.id, 'approve')} className="btn btn-primary">
                  Approve
                </button>
                <button onClick={() => decide(post.id, 'remove')} className="btn btn-quiet">
                  Remove
                </button>
                <button onClick={() => setBanning(post.id)} className="btn btn-quiet">
                  Ban member…
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
