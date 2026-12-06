-- 0003_command_rpcs.sql
-- Security-definer command RPCs with explicit role checks and outbox events

create or replace function public.create_organization(
  p_name text,
  p_slug text,
  p_country text default 'IN',
  p_currency char(3) default 'INR',
  p_business_type text default 'b2b_agency'
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org_id uuid;
begin
  if auth.uid() is null then
    raise exception 'UNAUTHORIZED';
  end if;

  insert into public.organizations (name, slug, country, default_currency, business_type, created_by)
  values (p_name, p_slug, p_country, p_currency, p_business_type, auth.uid())
  returning id into v_org_id;

  insert into public.organization_members (organization_id, user_id, role, is_active)
  values (v_org_id, auth.uid(), 'owner', true);

  return v_org_id;
end;
$$;

create or replace function public.create_invoice_draft(
  p_org_id uuid,
  p_client_id uuid,
  p_invoice_number text,
  p_currency char(3),
  p_subtotal numeric(18,2),
  p_tax_total numeric(18,2),
  p_total numeric(18,2),
  p_issue_date date,
  p_due_date date,
  p_po_number text default null,
  p_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_invoice_id uuid;
begin
  if not private.has_org_role(p_org_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]) then
    raise exception 'ROLE_INSUFFICIENT';
  end if;

  if not exists (select 1 from public.clients c where c.id = p_client_id and c.organization_id = p_org_id) then
    raise exception 'CLIENT_NOT_IN_ORG';
  end if;

  insert into public.invoices (
    organization_id, client_id, invoice_number, currency,
    subtotal, tax_total, total, issue_date, due_date,
    po_number, description, created_by
  )
  values (
    p_org_id, p_client_id, p_invoice_number, p_currency,
    p_subtotal, p_tax_total, p_total, p_issue_date, p_due_date,
    p_po_number, p_description, auth.uid()
  )
  returning id into v_invoice_id;

  insert into public.event_outbox (organization_id, event_type, aggregate_type, aggregate_id, payload)
  values (
    p_org_id,
    'invoice.draft_created',
    'invoice',
    v_invoice_id,
    jsonb_build_object('invoice_id', v_invoice_id, 'invoice_number', p_invoice_number)
  );

  return v_invoice_id;
end;
$$;

create or replace function public.request_invoice_validation(
  p_org_id uuid,
  p_invoice_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_run_id uuid;
begin
  if not private.has_org_role(p_org_id, array['owner','admin','finance_manager','ar_specialist']::public.org_role[]) then
    raise exception 'ROLE_INSUFFICIENT';
  end if;

  insert into public.validation_runs (organization_id, invoice_id, status, created_by)
  values (p_org_id, p_invoice_id, 'queued', auth.uid())
  returning id into v_run_id;

  insert into public.event_outbox (organization_id, event_type, aggregate_type, aggregate_id, payload)
  values (
    p_org_id,
    'invoice.validation_requested',
    'validation_run',
    v_run_id,
    jsonb_build_object('validation_run_id', v_run_id, 'invoice_id', p_invoice_id)
  );

  return v_run_id;
end;
$$;

create or replace function public.decide_approval(
  p_org_id uuid,
  p_approval_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_requester uuid;
begin
  if not private.has_org_role(p_org_id, array['owner','admin','finance_manager']::public.org_role[]) then
    raise exception 'ROLE_INSUFFICIENT';
  end if;

  select requested_by into v_requester
  from public.approvals
  where id = p_approval_id and organization_id = p_org_id and status = 'pending';

  if v_requester is null then
    raise exception 'APPROVAL_NOT_FOUND';
  end if;

  if v_requester = auth.uid() then
    raise exception 'CANNOT_SELF_APPROVE';
  end if;

  update public.approvals
  set status = p_decision,
      decided_by = auth.uid(),
      decision_note = p_note,
      decided_at = now()
  where id = p_approval_id and organization_id = p_org_id;

  insert into public.event_outbox (organization_id, event_type, aggregate_type, aggregate_id, payload)
  values (
    p_org_id,
    'approval.decided',
    'approval',
    p_approval_id,
    jsonb_build_object('approval_id', p_approval_id, 'decision', p_decision)
  );
end;
$$;
