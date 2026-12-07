-- 0014_onboarding_completed.sql
alter table public.organizations
  add column if not exists onboarding_completed boolean not null default false;
