# Job Hunter

A smart job-search platform: scans jobs, scores the match against your resume, tailors your resume per job (without ever inventing anything), prepares you for interviews, and learns from your feedback.

Spec: see the product spec doc (Hebrew).

## Status — Sprint 1

- [x] Next.js 16 + Supabase (Auth, Postgres, Storage) + RTL Hebrew UI, installable as a PWA
- [x] Full DB schema with Row Level Security (`supabase/migrations/0001_init.sql`)
- [x] Resume upload (PDF/DOCX) → structured JSON Resume + critique (Claude Sonnet)
- [x] **Facts vault**: every skill/tool/experience extracted with its source phrase; only user-verified facts will be used for tailoring
- [x] Search preferences (roles, city, distance, work mode, job language, salary)
- [ ] Sprint 2: Apify ingestion, requirement extraction, match score, job feed

## Setup

1. **Supabase** — create a free project at supabase.com.
   - SQL Editor → paste and run `supabase/migrations/0001_init.sql`.
   - Authentication → URL Configuration → add `http://localhost:3000/auth/callback` (and your Vercel URL later) to Redirect URLs.
2. **Claude API key** — create one in the Claude Console (platform.claude.com) and add a few dollars of credit.
3. Copy `.env.example` to `.env.local` and fill in the values.
4. `npm install && npm run dev` → http://localhost:3000

## Deploy

Import the GitHub repo in Vercel, add the same env vars, deploy. Add the Vercel URL's `/auth/callback` to Supabase redirect URLs.

## Principles

- **Honesty is enforced in code, not just prompts.** The platform never adds, upgrades or implies a skill, tool, title or experience the user hasn't verified.
- **Models are configuration.** `src/lib/ai/models.ts` routes high-volume work to Haiku and writing to Sonnet; swap via env vars.
