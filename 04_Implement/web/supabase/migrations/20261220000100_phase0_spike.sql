-- Phase 0 spikes S1-S3 only. Dropped by a later migration before phase 1 (M6).
-- Reached only with the service-role key: RLS on, no policies, no grants.

create table public.spike_push_subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  label text not null check (char_length(label) between 1 and 40),
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.spike_scheduled_pushes (
  id bigint generated always as identity primary key,
  subscription_id bigint not null references public.spike_push_subscriptions (id) on delete cascade,
  due_at timestamptz not null,
  sent_at timestamptz,
  result text check (result in ('sent', 'failed')),
  created_at timestamptz not null default now()
);

create index spike_scheduled_pushes_due_idx
  on public.spike_scheduled_pushes (due_at)
  where sent_at is null;

create table public.spike_heartbeats (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  sent int not null default 0,
  gone int not null default 0,
  failed int not null default 0
);

create index spike_heartbeats_at_idx on public.spike_heartbeats (at);

alter table public.spike_push_subscriptions enable row level security;
alter table public.spike_scheduled_pushes enable row level security;
alter table public.spike_heartbeats enable row level security;

revoke all on public.spike_push_subscriptions, public.spike_scheduled_pushes, public.spike_heartbeats
  from anon, authenticated;
