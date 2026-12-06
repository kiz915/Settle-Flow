-- 0011_automations_and_stripe.sql
-- Add stripe & nvidia_nim providers and create automation_rules + automation_runs with RLS.

alter table public.organization_integrations
  drop constraint if exists organization_integrations_provider_check;

alter table public.organization_integrations
  add constraint organization_integrations_provider_check
  check (provider in ('quickbooks', 'xero', 'zoho_books', 'gmail', 'outlook', 'resend', 'webhook', 'stripe', 'nvidia_nim'));

create table if not exists public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  trigger_provider text not null check (trigger_provider in ('quickbooks', 'xero', 'zoho_books', 'gmail', 'outlook', 'stripe', 'manual')),
  trigger_event text not null,
  action_type text not null check (action_type in ('pre_send_check', 'classify_and_draft', 'attach_payment_link', 'reconcile_payment', 'ai_brainstorm_rule')),
  model_id text not null default 'meta/llama-3.3-70b-instruct',
  is_enabled boolean not null default true,
  require_human_approval boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  rule_id uuid references public.automation_rules(id) on delete set null,
  status text not null check (status in ('completed', 'paused_for_human', 'failed')),
  input_payload jsonb not null default '{}'::jsonb,
  output_summary text not null,
  ai_model text,
  created_at timestamptz not null default now()
);

alter table public.automation_rules enable row level security;
alter table public.automation_runs enable row level security;

create policy "org members read automation rules"
on public.automation_rules for select to authenticated
using (private.is_org_member(organization_id));

create policy "org admins manage automation rules"
on public.automation_rules for all to authenticated
using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]))
with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));

create policy "org members read automation runs"
on public.automation_runs for select to authenticated
using (private.is_org_member(organization_id));

create policy "org admins insert automation runs"
on public.automation_runs for insert to authenticated
with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

grant select, insert, update, delete on
  public.automation_rules,
  public.automation_runs
to authenticated;
