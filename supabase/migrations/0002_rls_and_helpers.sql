-- 0002_rls_and_helpers.sql
-- Tenant isolation helpers and strict Row Level Security policies

create or replace function private.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_org_id
      and m.user_id = auth.uid()
      and m.is_active = true
  );
$$;

create or replace function private.has_org_role(p_org_id uuid, p_roles public.org_role[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = p_org_id
      and m.user_id = auth.uid()
      and m.is_active = true
      and m.role = any(p_roles)
  );
$$;

-- Enable RLS on all tenant tables
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
alter table public.client_requirements enable row level security;
alter table public.vendor_documents enable row level security;
alter table public.invoices enable row level security;
alter table public.validation_runs enable row level security;
alter table public.blockers enable row level security;
alter table public.tasks enable row level security;
alter table public.approvals enable row level security;
alter table public.payments enable row level security;
alter table public.event_outbox enable row level security;
alter table public.idempotency_keys enable row level security;

-- Revoke direct INSERT on invoices & event_outbox from authenticated (must use RPCs)
revoke insert on public.invoices from authenticated;
revoke all on public.event_outbox from authenticated, anon;

create policy "members read own orgs" on public.organizations
  for select to authenticated
  using (private.is_org_member(id));

create policy "owners admins update orgs" on public.organizations
  for update to authenticated
  using (private.has_org_role(id, array['owner','admin']::public.org_role[]));

create policy "members read org membership" on public.organization_members
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read clients" on public.clients
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "finance roles write clients" on public.clients
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

create policy "members read contacts" on public.client_contacts
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read requirements" on public.client_requirements
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read vendor docs" on public.vendor_documents
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read invoices" on public.invoices
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read validation runs" on public.validation_runs
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read blockers" on public.blockers
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read tasks" on public.tasks
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read approvals" on public.approvals
  for select to authenticated
  using (private.is_org_member(organization_id));

create policy "members read payments" on public.payments
  for select to authenticated
  using (private.is_org_member(organization_id));
