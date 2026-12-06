-- 0013_org_subscriptions_and_leads.sql
-- Track real org subscription plan/billing status (server/webhook controlled) and enterprise leads.

alter table public.organizations
  add column if not exists plan text not null default 'trial' check (plan in ('trial', 'pro', 'team', 'enterprise')),
  add column if not exists billing_status text not null default 'trialing' check (billing_status in ('trialing', 'active', 'past_due', 'canceled', 'incomplete')),
  add column if not exists billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'annual')),
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists trial_ends_at timestamptz not null default (now() + interval '14 days');

create table if not exists public.enterprise_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text not null,
  entities text not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.enterprise_leads enable row level security;

create policy "anyone can submit enterprise lead"
on public.enterprise_leads
for insert to anon, authenticated
with check (true);

grant insert on public.enterprise_leads to anon, authenticated;
