import { useState, type FormEvent } from 'react';
import type { Member } from '../lib/community';
import { community } from '../lib/communityApi';

const showCode = (code: string) => code.match(/.{4}/g)?.join('-') ?? code;

export function JoinCard({ shared, onJoined }: { shared: boolean; onJoined: (member: Member, code: string | null) => void }) {
  const [hasCode, setHasCode] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: 'join' | 'signin') => {
    setBusy(true);
    setError(null);
    try {
      const result = await community<{ member: Member; code?: string }>(action, action === 'signin' ? { code } : {});
      onJoined(result.member, result.code ?? null);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl bg-surface p-5 sm:p-7">
      <h2 className="text-2xl">Join to post or reply</h2>
      <p className="mt-2">No email, no name, no password. We only remember that you're a member.</p>
      <ul className="mt-4 list-disc space-y-1 pl-5">
        <li>It's for adults aged 18 and over.</li>
        <li>Be kind, and share your own story, not someone else's.</li>
        <li>
          {shared
            ? 'Posts are public, and anyone can report one. A moderator then decides.'
            : 'Only you can see your posts, and they are deleted after 24 hours.'}
        </li>
        <li>This isn't a crisis service. For that, talk to a person on a helpline.</li>
      </ul>
      {hasCode ? (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void run('signin');
          }}
          className="mt-5 flex flex-wrap gap-2"
        >
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-label="Recovery code"
            placeholder="Recovery code"
            autoComplete="off"
            className="field min-w-0 flex-1 basis-56"
          />
          <button type="submit" disabled={busy || !code.trim()} className="btn btn-primary">
            Sign in
          </button>
        </form>
      ) : (
        <button onClick={() => run('join')} disabled={busy} className="btn btn-primary mt-5">
          {busy ? 'Joining…' : "I'm 18 or over, join"}
        </button>
      )}
      <button onClick={() => setHasCode(!hasCode)} className="link mt-4 block text-sm">
        {hasCode ? "I don't have a code" : 'I already have a recovery code'}
      </button>
      {error && <p role="alert" className="mt-3 font-medium text-help">{error}</p>}
    </div>
  );
}

export function NewCode({ code, onDone }: { code: string; onDone: () => void }) {
  return (
    <div role="status" className="mb-4 rounded-3xl bg-violet p-5 sm:p-7">
      <h2 className="text-2xl">You're in. Save your recovery code</h2>
      <p className="mt-2">It's the only way back into this account from another browser. We can't show it again.</p>
      <p className="mt-4 select-all break-all rounded-xl bg-surface p-4 text-lg font-semibold">{showCode(code)}</p>
      <button onClick={onDone} className="btn btn-primary mt-4">
        I've saved it
      </button>
    </div>
  );
}

export function Membership({ member, onLeft }: { member: Member; onLeft: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = async (action: 'signout' | 'leave') => {
    try {
      await community(action);
      onLeft();
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  return (
    <details className="mt-6 rounded-3xl bg-surface p-5">
      <summary className="cursor-pointer font-medium">Your membership</summary>
      <p className="mt-3 text-sm text-soft">Member ID</p>
      <p className="select-all break-all text-sm">{member.id}</p>
      {confirming ? (
        <div className="mt-4">
          <p>This deletes your account, posts and replies for good.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => end('leave')} className="btn btn-help py-2">
              Delete everything
            </button>
            <button onClick={() => setConfirming(false)} className="btn btn-quiet py-2">
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <button onClick={() => end('signout')} className="link">
            Sign out
          </button>
          <button onClick={() => setConfirming(true)} className="link">
            Delete my account
          </button>
        </div>
      )}
      <p className="mt-3 text-sm text-soft">You need your recovery code to sign back in.</p>
      {error && <p role="alert" className="mt-2 text-help">{error}</p>}
    </details>
  );
}
