-- 0001_core_schema.sql
-- Multi-tenant SettleFlow domain schema (PostgreSQL + Supabase)

create extension if not exists "pgcrypto";

create schema if not exists private;

do $$ begin
  create type public.org_role as enum (
    'owner',
    'admin',
    'finance_manager',
    'ar_specialist',
    'account_manager',
    'viewer'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  country text not null default 'IN',
  default_currency char(3) not null default 'INR',
  business_type text not null default 'b2b_agency',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  tax_id text,
  payment_terms_days integer not null default 30,
  portal_url text,
  created_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  name text not null,
  email text not null,
  contact_role text not null default 'ap',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);

create table if not exists public.client_requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  rule_code text not null,
  is_required boolean not null default true,
  notes text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete cascade
);

create table if not exists public.vendor_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  doc_type text not null,
  storage_path text not null,
  status text not null default 'verified',
  expires_at date,
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  invoice_number text not null,
  currency char(3) not null default 'INR',
  subtotal numeric(18,2) not null default 0,
  tax_total numeric(18,2) not null default 0,
  total numeric(18,2) not null,
  issue_date date not null default current_date,
  due_date date not null,
  po_number text,
  description text,
  workflow_status text not null default 'draft',
  readiness_state text not null default 'unvalidated',
  payment_status text not null default 'unpaid',
  created_by uuid not null references auth.users(id),
  submitted_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, invoice_number),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete restrict
);

create table if not exists public.validation_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  status text not null default 'queued',
  readiness_state text not null default 'pending',
  results jsonb not null default '[]'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  foreign key (invoice_id, organization_id) references public.invoices(id, organization_id) on delete cascade
);

create table if not exists public.blockers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  category text not null,
  status text not null default 'open',
  summary text not null,
  draft_subject text,
  draft_body text,
  resolved_by uuid references auth.users(id),
  resolved_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  foreign key (invoice_id, organization_id) references public.invoices(id, organization_id) on delete cascade
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  blocker_id uuid references public.blockers(id) on delete set null,
  title text not null,
  assigned_to uuid references auth.users(id),
  status text not null default 'open',
  due_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (invoice_id, organization_id) references public.invoices(id, organization_id) on delete cascade
);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null,
  blocker_id uuid references public.blockers(id) on delete set null,
  action_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  requested_by uuid not null references auth.users(id),
  decided_by uuid references auth.users(id),
  decision_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  foreign key (invoice_id, organization_id) references public.invoices(id, organization_id) on delete cascade
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid,
  currency char(3) not null default 'INR',
  amount numeric(18,2) not null,
  reference text,
  received_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  foreign key (client_id, organization_id) references public.clients(id, organization_id) on delete set null
);

create table if not exists public.event_outbox (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null,
  aggregate_type text not null,
  aggregate_id uuid not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create table if not exists public.idempotency_keys (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  idempotency_key text not null,
  endpoint text not null,
  response_status integer not null,
  response_body jsonb not null,
  created_at timestamptz not null default now(),
  unique (organization_id, idempotency_key, endpoint)
);
