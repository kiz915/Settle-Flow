-- 0008_team_integrations_webhooks_audit.sql
-- Team invitations, org integrations/notification prefs, webhooks, and audit log table with RLS.

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role public.org_role not null default 'ar_specialist',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.organization_integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null check (provider in ('quickbooks', 'xero', 'zoho_books', 'gmail', 'outlook', 'resend', 'webhook')),
  status text not null default 'disconnected' check (status in ('connected', 'disconnected', 'error')),
  config jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (organization_id, provider)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.organization_invitations enable row level security;
alter table public.organization_integrations enable row level security;
alter table public.audit_logs enable row level security;

create policy "org members read invitations"
on public.organization_invitations for select to authenticated
using (private.is_org_member(organization_id));

create policy "org admins manage invitations"
on public.organization_invitations for all to authenticated
using (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]))
with check (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]));

create policy "org members read integrations"
on public.organization_integrations for select to authenticated
using (private.is_org_member(organization_id));

create policy "org admins manage integrations"
on public.organization_integrations for all to authenticated
using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]))
with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));

create policy "org members read audit logs"
on public.audit_logs for select to authenticated
using (private.is_org_member(organization_id));

create policy "org members insert audit logs"
on public.audit_logs for insert to authenticated
with check (private.is_org_member(organization_id));

grant select, insert, update, delete on
  public.organization_invitations,
  public.organization_integrations,
  public.audit_logs
to authenticated;
