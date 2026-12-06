-- 0006_org_write_policies.sql
-- Allow finance roles to manage blockers, tasks, approvals, and contacts within their own organization

create policy "finance roles write contacts" on public.client_contacts
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

create policy "finance roles write requirements" on public.client_requirements
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

create policy "finance roles write blockers" on public.blockers
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

create policy "finance roles write tasks" on public.tasks
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist','account_manager']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist','account_manager']::public.org_role[]));

create policy "finance roles insert approvals" on public.approvals
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]));

create policy "finance roles write payments" on public.payments
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]))
  with check (private.has_org_role(organization_id, array['owner','admin','finance_manager']::public.org_role[]));
