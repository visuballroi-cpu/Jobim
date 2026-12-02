-- Jobim: full database setup for a NEW Supabase project (migrations 0001 + 0002 combined).
-- Paste into SQL Editor and click Run.

-- Job Hunter — initial schema
-- Every user-owned row carries user_id and is protected by Row Level Security.
-- Jobs and companies are shared (scraped once, matched for many users).

create schema if not exists extensions;
create extension if not exists vector with schema extensions;

-- ---------- Profile ----------
create table public.profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  full_name      text,
  target_roles   text[] not null default '{}',
  seniority      text,                       -- junior / mid / senior / lead
  home_city      text,
  home_lat       double precision,
  home_lng       double precision,
  max_distance_km int,
  work_modes     text[] not null default '{onsite,hybrid,remote}',
  salary_min     int,                        -- monthly gross, ILS
  salary_max     int,
  excluded_companies text[] not null default '{}',
  job_languages  text[] not null default '{he,en}',
  ui_language    text not null default 'he',
  embedding      extensions.vector(1024),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------- Verified facts vault (the honesty guarantee) ----------
-- Every claim in a tailored resume must map to a fact the user verified.
create table public.facts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('skill','tool','experience','education','certification','language','achievement','project')),
  label       text not null,                 -- e.g. "PostgreSQL", "Backend Developer @ Acme"
  level       text,                          -- skills/tools: familiar / working / expert (never upgraded by AI)
  years       numeric(4,1),
  details     jsonb not null default '{}',   -- dates, company, metrics...
  source      text not null default 'resume' check (source in ('resume','user')),
  verified    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index facts_user_idx on public.facts(user_id);

-- ---------- Resumes ----------
create table public.resumes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('master','tailored')),
  parent_id    uuid references public.resumes(id) on delete set null,
  job_id       uuid,                         -- set for tailored resumes
  language     text not null default 'en',
  file_path    text,                         -- original upload in Storage
  data         jsonb not null,               -- JSON Resume schema
  quality      jsonb,                        -- critique: score + notes
  template     text not null default 'classic',
  version      int not null default 1,
  created_at   timestamptz not null default now()
);
create index resumes_user_idx on public.resumes(user_id);

-- ---------- Shared: companies & jobs ----------
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  name_norm   text not null unique,
  website     text,
  sector      text,                          -- Cybersecurity / FinTech / SportTech ...
  stage       text,                          -- early_startup / growth / enterprise / mnc_rnd / software_house / government
  size        text,
  notes       jsonb not null default '{}',
  classified_at timestamptz
);

create table public.jobs (
  id           uuid primary key default gen_random_uuid(),
  source       text not null,                -- linkedin / drushim / alljobs / manual ...
  external_id  text,
  url          text,
  title        text not null,
  company_id   uuid references public.companies(id),
  company_name text not null,
  location     text,
  lat          double precision,
  lng          double precision,
  work_mode    text,                         -- onsite / hybrid / remote
  employment_type text,
  language     text,                         -- he / en
  description  text not null,
  requirements jsonb,                        -- extracted: [{text, type, required, years}]
  salary_min   int,
  salary_max   int,
  posted_at    timestamptz,
  dedupe_hash  text not null,
  embedding    extensions.vector(1024),
  created_at   timestamptz not null default now(),
  unique (source, external_id)
);
create index jobs_dedupe_idx on public.jobs(dedupe_hash);
create index jobs_posted_idx on public.jobs(posted_at desc);

-- ---------- Matches ----------
create table public.matches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  job_id      uuid not null references public.jobs(id) on delete cascade,
  resume_id   uuid references public.resumes(id) on delete cascade,
  score       int not null check (score between 0 and 100),
  breakdown   jsonb not null,                -- per component + have / partial / missing
  algo_version text not null,
  distance_km numeric(6,1),
  is_adjacent boolean not null default false,
  user_reaction text check (user_reaction in ('interested','not_relevant')),
  created_at  timestamptz not null default now(),
  unique (user_id, job_id, resume_id)
);

-- ---------- Applications & pipeline ----------
create type public.app_status as enum (
  'found','saved','resume_ready','applied','screening','technical_interview',
  'home_assignment','final_interview','offer','hired','rejected','withdrew','ghosted'
);

create table public.applications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  job_id       uuid not null references public.jobs(id),
  resume_id    uuid references public.resumes(id),
  status       public.app_status not null default 'saved',
  interview_round int,
  channel      text,                         -- site / referral / recruiter ...
  applied_at   timestamptz,
  updated_at   timestamptz not null default now(),
  unique (user_id, job_id)
);

create table public.status_events (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status    public.app_status,
  to_status      public.app_status not null,
  source         text not null default 'manual' check (source in ('manual','auto','gmail')),
  created_at     timestamptz not null default now()
);

create table public.feedback (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  stage          public.app_status not null,
  feeling        int check (feeling between 1 and 5),
  text           text,
  tags           text[] not null default '{}',
  created_at     timestamptz not null default now()
);

create table public.insights (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('resume','interview','skill_gap','salary')),
  content     jsonb not null,
  priority    int not null default 0,
  status      text not null default 'open' check (status in ('open','done','dismissed')),
  created_at  timestamptz not null default now()
);

create table public.interview_preps (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  round_type     text,
  content        jsonb not null,
  created_at     timestamptz not null default now()
);

-- ---------- Row Level Security ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','facts','resumes','matches','applications','status_events','feedback','insights','interview_preps']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Shared tables: readable by signed-in users, written only by the service role (ingestion worker).
alter table public.jobs enable row level security;
alter table public.companies enable row level security;
create policy "read jobs" on public.jobs for select to authenticated using (true);
create policy "read companies" on public.companies for select to authenticated using (true);

-- ---------- Storage bucket for original resume files ----------
insert into storage.buckets (id, name, public) values ('resumes', 'resumes', false)
  on conflict (id) do nothing;
create policy "own resume files" on storage.objects for all to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);


-- Sprint 2: job scanning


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
