-- Community wall. Safe to run more than once.
-- Everything lives in its own schema, so it can share a database with another app.
-- On Supabase, do not add "reflectify" to the exposed schemas: only the server should reach it.
create schema if not exists reflectify;
revoke all on schema reflectify from public;

create table if not exists reflectify.members (
  id uuid primary key default gen_random_uuid(),
  -- SHA-256 of the member's private code. The code itself is never stored.
  key_hash text not null unique,
  moderator boolean not null default false,
  banned_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists reflectify.posts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references reflectify.members on delete cascade,
  topic text not null,
  body text not null check (char_length(body) between 1 and 400),
  -- held: hidden until a moderator looks at it.
  status text not null default 'visible' check (status in ('visible', 'held', 'removed')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists posts_by_time on reflectify.posts (status, created_at desc);
create index if not exists posts_by_member on reflectify.posts (member_id, created_at);

create table if not exists reflectify.support (
  post_id uuid not null references reflectify.posts on delete cascade,
  member_id uuid not null references reflectify.members on delete cascade,
  kind text not null,
  primary key (post_id, member_id)
);

create table if not exists reflectify.reports (
  post_id uuid not null references reflectify.posts on delete cascade,
  member_id uuid not null references reflectify.members on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, member_id)
);

create table if not exists reflectify.decisions (
  id bigint generated always as identity primary key,
  -- Kept as plain ids, so the record survives if a post or member is deleted.
  moderator_id uuid not null,
  post_id uuid not null,
  decision text not null,
  created_at timestamptz not null default now()
);

-- Slows down mass sign-ups. Holds a scrambled address for at most a day.
create table if not exists reflectify.joins (
  source text not null,
  created_at timestamptz not null default now()
);
