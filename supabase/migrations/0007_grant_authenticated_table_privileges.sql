-- Ensure authenticated role has table-level privileges while RLS enforces tenant isolation.
grant select, insert, update, delete on
  public.organizations,
  public.organization_members,
  public.clients,
  public.client_contacts,
  public.client_requirements,
  public.vendor_documents,
  public.invoices,
  public.blockers,
  public.tasks,
  public.approvals,
  public.payments,
  public.validation_runs,
  public.idempotency_keys
to authenticated;
