-- 0012_supabase_advisors_hardening.sql
-- 1. Add UPDATE storage policy for settleflow-private (upsert support per Supabase Storage guide)
create policy "finance roles can update private files"
on storage.objects
for update to authenticated
using (
  bucket_id = 'settleflow-private'
  and case
    when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.has_org_role(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','finance_manager','ar_specialist']::public.org_role[]
    )
    else false
  end
)
with check (
  bucket_id = 'settleflow-private'
  and case
    when split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.has_org_role(
      split_part(name, '/', 1)::uuid,
      array['owner','admin','finance_manager','ar_specialist']::public.org_role[]
    )
    else false
  end
);

-- 2. Replace FOR ALL policies with INSERT/UPDATE/DELETE to eliminate multiple permissive SELECT policies
drop policy if exists "org admins manage invitations" on public.organization_invitations;
create policy "org admins insert invitations" on public.organization_invitations
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]));
create policy "org admins update invitations" on public.organization_invitations
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]));
create policy "org admins delete invitations" on public.organization_invitations
  for delete to authenticated
  using (private.has_org_role(organization_id, array['owner','admin']::public.org_role[]));

drop policy if exists "org admins manage integrations" on public.organization_integrations;
create policy "org admins insert integrations" on public.organization_integrations
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));
create policy "org admins update integrations" on public.organization_integrations
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));
create policy "org admins delete integrations" on public.organization_integrations
  for delete to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));

drop policy if exists "org admins manage automation rules" on public.automation_rules;
create policy "org admins insert automation rules" on public.automation_rules
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));
create policy "org admins update automation rules" on public.automation_rules
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));
create policy "org admins delete automation rules" on public.automation_rules
  for delete to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));

-- 3. Covering indexes for high-traffic org & FK lookups
create index if not exists idx_clients_org_id on public.clients (organization_id);
create index if not exists idx_invoices_org_client on public.invoices (organization_id, client_id);
create index if not exists idx_blockers_org_inv on public.blockers (organization_id, invoice_id);
create index if not exists idx_tasks_org_inv on public.tasks (organization_id, invoice_id);
create index if not exists idx_payments_org_client on public.payments (organization_id, client_id);
create index if not exists idx_audit_logs_org_id on public.audit_logs (organization_id);
create index if not exists idx_automation_rules_org_id on public.automation_rules (organization_id);
create index if not exists idx_automation_runs_org_rule on public.automation_runs (organization_id, rule_id);
create index if not exists idx_vendor_docs_org_id on public.vendor_documents (organization_id);
create index if not exists idx_org_invites_org_id on public.organization_invitations (organization_id);
