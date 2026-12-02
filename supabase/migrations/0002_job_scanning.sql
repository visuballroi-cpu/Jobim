-- Sprint 2: job scanning

-- Security advisor: keep extensions out of the public schema.
create schema if not exists extensions;
alter extension vector set schema extensions;

-- One row per scraper run started on Apify. Written by the server (service role) only.
create table public.scan_runs (
  id           uuid primary key default gen_random_uuid(),
  source       text not null,              -- drushim / linkedin
  apify_run_id text unique,
  queries      text[] not null default '{}',
  status       text not null default 'running' check (status in ('running','succeeded','failed')),
  items_found  int,
  jobs_saved   int,
  error        text,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
alter table public.scan_runs enable row level security;
create policy "read scan runs" on public.scan_runs for select to authenticated using (true);

-- Skills tagged by the job board itself (Drushim / LinkedIn), kept alongside extracted requirements.
alter table public.jobs add column if not exists skills text[] not null default '{}';
alter table public.jobs add column if not exists added_by uuid references auth.users(id) on delete set null;
create index if not exists jobs_created_idx on public.jobs(created_at desc);
