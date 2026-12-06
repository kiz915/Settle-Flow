-- SettleFlow Database Schema
-- Version: 0.1 - Foundation
-- Modules: Identity, Organizations, Clients, Invoices, Validation, AI, Tasks, Payments, Audit

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================================
-- IDENTITY & ORGANIZATIONS (Module 1-2)
-- ============================================================================

CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    country_code CHAR(2) NOT NULL DEFAULT 'IN',
    currency_code CHAR(3) NOT NULL DEFAULT 'INR',
    business_type TEXT,
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    logo_url TEXT,
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    timezone TEXT DEFAULT 'Asia/Kolkata',
    locale TEXT DEFAULT 'en',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE org_role AS ENUM ('owner', 'admin', 'finance_manager', 'ar_specialist', 'account_manager', 'viewer', 'external_auditor');

CREATE TABLE organization_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role org_role NOT NULL DEFAULT 'viewer',
    invited_by UUID REFERENCES users(id),
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    deactivated_at TIMESTAMPTZ,
    UNIQUE (organization_id, user_id)
);

CREATE TABLE invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role org_role NOT NULL DEFAULT 'viewer',
    invited_by UUID NOT NULL REFERENCES users(id),
    token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions_audit (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    ip_address INET,
    user_agent TEXT,
    action TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- CLIENTS & VENDOR READINESS (Module 3-4)
-- ============================================================================

CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    code TEXT,
    legal_name TEXT NOT NULL,
    display_name TEXT,
    country_code CHAR(2) NOT NULL DEFAULT 'IN',
    billing_address JSONB,
    shipping_address JSONB,
    tax_id TEXT,
    tax_id_type TEXT,
    payment_terms TEXT,
    payment_terms_days INT DEFAULT 30,
    billing_currency CHAR(3) DEFAULT 'INR',
    submission_method TEXT,
    portal_url TEXT,
    portal_instructions TEXT,
    cutoff_day_of_week INT,
    cutoff_time TIME,
    timezone TEXT DEFAULT 'Asia/Kolkata',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, code)
);

CREATE TABLE client_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    role TEXT,
    department TEXT,
    is_primary_ap BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    verified_by UUID REFERENCES users(id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE client_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    requirement_type TEXT NOT NULL,
    requirement_key TEXT NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    validation_regex TEXT,
    validation_message TEXT,
    depends_on_requirement_id UUID REFERENCES client_requirements(id),
    applies_to_amount_above NUMERIC(18,2),
    applies_to_currencies TEXT[],
    sort_order INT DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (client_id, requirement_key)
);

CREATE TABLE requirement_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requirement_id UUID NOT NULL REFERENCES client_requirements(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES users(id),
    previous_value JSONB,
    new_value JSONB,
    change_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vendor_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    document_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    checksum TEXT NOT NULL,
    issued_by TEXT,
    issued_at DATE,
    expires_at DATE,
    status TEXT NOT NULL DEFAULT 'pending',
    verified_at TIMESTAMPTZ,
    verified_by UUID REFERENCES users(id),
    rejection_reason TEXT,
    version INT NOT NULL DEFAULT 1,
    previous_version_id UUID REFERENCES vendor_documents(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE document_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES vendor_documents(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    verified_by UUID REFERENCES users(id),
    status TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE client_portal_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    portal_name TEXT NOT NULL,
    portal_url TEXT,
    api_endpoint TEXT,
    auth_type TEXT,
    credentials_encrypted JSONB,
    sync_enabled BOOLEAN DEFAULT FALSE,
    last_synced_at TIMESTAMPTZ,
    sync_status TEXT,
    sync_error TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INVOICES & VALIDATION (Module 5-6)
-- ============================================================================

CREATE TYPE invoice_status AS ENUM (
    'draft', 'pending_validation', 'validated', 'blocked',
    'pending_approval', 'approved', 'submitted', 'rejected',
    'partially_paid', 'paid', 'overdue', 'disputed', 'written_off', 'cancelled'
);

CREATE TYPE invoice_source AS ENUM ('manual', 'csv_import', 'pdf_upload', 'api', 'accounting_sync', 'email_extraction');

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL,
    client_invoice_number TEXT,
    source invoice_source NOT NULL DEFAULT 'manual',
    status invoice_status NOT NULL DEFAULT 'draft',
    amount NUMERIC(18,2) NOT NULL,
    tax_amount NUMERIC(18,2) DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'INR',
    exchange_rate NUMERIC(12,6) DEFAULT 1.0,
    base_currency_amount NUMERIC(18,2),
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    payment_terms TEXT,
    payment_terms_days INT,
    po_number TEXT,
    po_date DATE,
    po_amount NUMERIC(18,2),
    reference_number TEXT,
    notes TEXT,
    internal_notes TEXT,
    submitted_at TIMESTAMPTZ,
    submitted_by UUID REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES users(id),
    paid_at TIMESTAMPTZ,
    paid_amount NUMERIC(18,2) DEFAULT 0,
    days_overdue INT GENERATED ALWAYS AS (
        CASE
            WHEN status IN ('paid', 'cancelled', 'written_off') THEN 0
            WHEN due_date < CURRENT_DATE THEN CURRENT_DATE - due_date
            ELSE 0
        END
    ) STORED,
    readiness_score INT DEFAULT 0,
    pre_send_blocked BOOLEAN DEFAULT TRUE,
    human_action_task TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, invoice_number)
);

CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    line_number INT NOT NULL,
    description TEXT NOT NULL,
    quantity NUMERIC(12,3) DEFAULT 1,
    unit_price NUMERIC(18,2) NOT NULL,
    tax_rate NUMERIC(5,2) DEFAULT 0,
    tax_amount NUMERIC(18,2) DEFAULT 0,
    total_amount NUMERIC(18,2) NOT NULL,
    hs_code TEXT,
    sac_code TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    checksum TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    extraction_status TEXT DEFAULT 'pending',
    extraction_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_extractions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    extracted_by TEXT NOT NULL,
    confidence NUMERIC(5,2),
    raw_text TEXT,
    extracted_fields JSONB NOT NULL,
    validated_fields JSONB,
    validation_errors JSONB,
    requires_review BOOLEAN DEFAULT FALSE,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    check_type TEXT NOT NULL,
    check_key TEXT NOT NULL,
    label TEXT NOT NULL,
    passed BOOLEAN NOT NULL,
    score INT,
    details JSONB,
    requirement_id UUID REFERENCES client_requirements(id),
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_source TEXT,
    actor_type TEXT,
    actor_id UUID,
    actor_name TEXT,
    previous_status invoice_status,
    new_status invoice_status,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    po_number TEXT NOT NULL,
    po_date DATE,
    amount NUMERIC(18,2),
    currency_code CHAR(3) DEFAULT 'INR',
    status TEXT DEFAULT 'active',
    valid_from DATE,
    valid_until DATE,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, client_id, po_number)
);

CREATE TABLE invoice_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    attachment_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    checksum TEXT NOT NULL,
    uploaded_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- AI, COMMUNICATION & TASKS (Module 7-9)
-- ============================================================================

CREATE TABLE email_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    email_address TEXT NOT NULL,
    display_name TEXT,
    access_token_encrypted TEXT,
    refresh_token_encrypted TEXT,
    token_expires_at TIMESTAMPTZ,
    watch_expiration TIMESTAMPTZ,
    scope TEXT[],
    status TEXT DEFAULT 'connecting',
    last_synced_at TIMESTAMPTZ,
    sync_cursor TEXT,
    error_message TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, email_address)
);

CREATE TABLE email_threads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    connection_id UUID REFERENCES email_connections(id) ON DELETE SET NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    subject TEXT,
    thread_id TEXT NOT NULL,
    participants JSONB DEFAULT '[]',
    status TEXT DEFAULT 'active',
    last_message_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, thread_id)
);

CREATE TABLE email_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    thread_id UUID NOT NULL REFERENCES email_threads(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    message_id TEXT NOT NULL,
    from_email TEXT NOT NULL,
    from_name TEXT,
    to_emails TEXT[] NOT NULL,
    cc_emails TEXT[],
    subject TEXT,
    body_text TEXT,
    body_html TEXT,
    received_at TIMESTAMPTZ NOT NULL,
    has_attachments BOOLEAN DEFAULT FALSE,
    attachments JSONB DEFAULT '[]',
    is_from_ap BOOLEAN DEFAULT FALSE,
    linked_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    classification JSONB,
    processed_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, message_id)
);

CREATE TYPE blocker_category AS ENUM (
    'missing_po', 'incorrect_invoice', 'missing_tax_doc', 'missing_vendor_registration',
    'incorrect_ap_contact', 'portal_submission_required', 'next_payment_cycle',
    'payment_awaiting_approval', 'invoice_not_received', 'partial_payment',
    'quality_dispute', 'contract_dispute', 'payment_processed',
    'tax_withholding', 'missing_timesheet', 'duplicate_invoice', 'unknown'
);

CREATE TYPE blocker_severity AS ENUM ('low', 'medium', 'high', 'critical');

CREATE TABLE blockers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    email_message_id UUID REFERENCES email_messages(id) ON DELETE SET NULL,
    category blocker_category NOT NULL,
    severity blocker_severity NOT NULL DEFAULT 'medium',
    confidence NUMERIC(5,2) NOT NULL,
    evidence JSONB DEFAULT '[]',
    suggested_action TEXT,
    requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
    draft_required BOOLEAN NOT NULL DEFAULT TRUE,
    detected_by TEXT NOT NULL,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES users(id),
    resolution_notes TEXT,
    metadata JSONB DEFAULT '{}'
);

CREATE TABLE ai_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    run_type TEXT NOT NULL,
    trigger_type TEXT,
    trigger_id UUID,
    input_data JSONB NOT NULL,
    output_data JSONB,
    model_used TEXT,
    tokens_used INT,
    cost_usd NUMERIC(10,6),
    status TEXT NOT NULL DEFAULT 'pending',
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE ai_suggestions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ai_run_id UUID NOT NULL REFERENCES ai_runs(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    suggestion_type TEXT NOT NULL,
    target_type TEXT,
    target_id UUID,
    suggestion_data JSONB NOT NULL,
    confidence NUMERIC(5,2),
    status TEXT DEFAULT 'pending',
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    applied_at TIMESTAMPTZ,
    applied_by UUID REFERENCES users(id),
    feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    blocker_id UUID REFERENCES blockers(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT DEFAULT 'medium',
    status TEXT DEFAULT 'pending',
    assigned_to UUID REFERENCES users(id),
    assigned_by UUID REFERENCES users(id),
    due_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES users(id),
    completion_evidence TEXT,
    parent_task_id UUID REFERENCES tasks(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE task_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    comment TEXT NOT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE approval_type AS ENUM (
    'email_draft', 'invoice_release', 'document_sharing', 'contact_change',
    'payment_reconciliation', 'vendor_profile_update', 'ai_automation_permission'
);

CREATE TABLE approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    approval_type approval_type NOT NULL,
    target_type TEXT NOT NULL,
    target_id UUID NOT NULL,
    requested_by UUID NOT NULL REFERENCES users(id),
    approvers UUID[] NOT NULL,
    required_approvals INT NOT NULL DEFAULT 1,
    current_approvals INT DEFAULT 0,
    status TEXT DEFAULT 'pending',
    payload JSONB NOT NULL,
    previous_value JSONB,
    new_value JSONB,
    decided_at TIMESTAMPTZ,
    decided_by UUID REFERENCES users(id),
    decision_notes TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE automation_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    trigger_event TEXT NOT NULL,
    conditions JSONB DEFAULT '{}',
    actions JSONB NOT NULL,
    safety_level TEXT NOT NULL DEFAULT 'human_approval',
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PAYMENTS & ANALYTICS (Module 10-11)
-- ============================================================================

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    payment_reference TEXT,
    amount NUMERIC(18,2) NOT NULL,
    currency_code CHAR(3) NOT NULL DEFAULT 'INR',
    received_at DATE NOT NULL,
    payment_method TEXT,
    bank_reference TEXT,
    remittance_info TEXT,
    status TEXT DEFAULT 'received',
    notes TEXT,
    imported_from TEXT,
    imported_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    allocated_amount NUMERIC(18,2) NOT NULL,
    allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    allocated_by UUID REFERENCES users(id),
    allocation_method TEXT,
    confidence NUMERIC(5,2),
    notes TEXT
);

CREATE TABLE remittance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    raw_text TEXT,
    parsed_data JSONB,
    invoice_numbers TEXT[],
    parsed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_promises (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    promised_amount NUMERIC(18,2),
    promised_date DATE NOT NULL,
    promised_by TEXT,
    source_type TEXT,
    source_id UUID,
    confidence NUMERIC(5,2),
    status TEXT DEFAULT 'pending',
    fulfilled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    snapshot_date DATE NOT NULL,
    metric_name TEXT NOT NULL,
    metric_value NUMERIC(18,4) NOT NULL,
    dimensions JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, snapshot_date, metric_name, dimensions)
);

CREATE TABLE client_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_invoices INT DEFAULT 0,
    total_amount NUMERIC(18,2) DEFAULT 0,
    paid_invoices INT DEFAULT 0,
    paid_amount NUMERIC(18,2) DEFAULT 0,
    overdue_invoices INT DEFAULT 0,
    overdue_amount NUMERIC(18,2) DEFAULT 0,
    avg_days_to_pay NUMERIC(6,2),
    first_pass_acceptance_rate NUMERIC(5,2),
    blocker_count INT DEFAULT 0,
    avg_blocker_resolution_days NUMERIC(6,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, client_id, period_start, period_end)
);

-- ============================================================================
-- PLATFORM & INTEGRATIONS (Module 12)
-- ============================================================================

CREATE TABLE integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    integration_type TEXT NOT NULL,
    provider TEXT NOT NULL,
    name TEXT,
    config_encrypted JSONB,
    credentials_encrypted JSONB,
    status TEXT DEFAULT 'disconnected',
    last_synced_at TIMESTAMPTZ,
    sync_status TEXT,
    sync_error TEXT,
    sync_cursor JSONB,
    webhook_url TEXT,
    webhook_secret TEXT,
    permissions TEXT[],
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, integration_type, provider)
);

CREATE TABLE webhook_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    headers JSONB,
    signature TEXT,
    status TEXT DEFAULT 'received',
    processed_at TIMESTAMPTZ,
    error_message TEXT,
    retry_count INT DEFAULT 0,
    idempotency_key TEXT,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, idempotency_key)
);

CREATE TABLE sync_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    records_processed INT DEFAULT 0,
    records_created INT DEFAULT 0,
    records_updated INT DEFAULT 0,
    records_failed INT DEFAULT 0,
    error_log JSONB DEFAULT '[]',
    cursor_before JSONB,
    cursor_after JSONB,
    triggered_by TEXT,
    metadata JSONB DEFAULT '{}'
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT,
    resource_id UUID,
    previous_value JSONB,
    new_value JSONB,
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'trial',
    billing_cycle TEXT DEFAULT 'monthly',
    current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_period_end TIMESTAMPTZ NOT NULL,
    trial_ends_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancelled_reason TEXT,
    payment_method_id TEXT,
    provider_subscription_id TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE usage_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    metric_name TEXT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT,
    action_url TEXT,
    action_label TEXT,
    priority TEXT DEFAULT 'normal',
    status TEXT DEFAULT 'unread',
    read_at TIMESTAMPTZ,
    related_type TEXT,
    related_id UUID,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE idempotency_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    response_status INT,
    response_body JSONB,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, key)
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Organizations
CREATE INDEX idx_organizations_slug ON organizations(slug);

-- Users & Members
CREATE INDEX idx_organization_members_org ON organization_members(organization_id);
CREATE INDEX idx_organization_members_user ON organization_members(user_id);
CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_invitations_org ON invitations(organization_id);
CREATE INDEX idx_sessions_audit_user ON sessions_audit(user_id);
CREATE INDEX idx_sessions_audit_org ON sessions_audit(organization_id);

-- Clients
CREATE INDEX idx_clients_org ON clients(organization_id);
CREATE INDEX idx_clients_code ON clients(organization_id, code);
CREATE INDEX idx_clients_active ON clients(organization_id, is_active);
CREATE INDEX idx_client_contacts_client ON client_contacts(client_id);
CREATE INDEX idx_client_contacts_email ON client_contacts(email);
CREATE INDEX idx_client_requirements_client ON client_requirements(client_id);
CREATE INDEX idx_vendor_documents_org ON vendor_documents(organization_id);
CREATE INDEX idx_vendor_documents_expires ON vendor_documents(expires_at);

-- Invoices
CREATE INDEX idx_invoices_org ON invoices(organization_id);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(organization_id, status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_invoice_number ON invoices(organization_id, invoice_number);
CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX idx_invoice_files_invoice ON invoice_files(invoice_id);
CREATE INDEX idx_invoice_extractions_invoice ON invoice_extractions(invoice_id);
CREATE INDEX idx_invoice_checks_invoice ON invoice_checks(invoice_id);
CREATE INDEX idx_invoice_events_invoice ON invoice_events(invoice_id);
CREATE INDEX idx_invoice_events_created ON invoice_events(created_at);
CREATE INDEX idx_purchase_orders_client ON purchase_orders(client_id);
CREATE INDEX idx_invoice_attachments_invoice ON invoice_attachments(invoice_id);

-- Email & AI
CREATE INDEX idx_email_connections_org ON email_connections(organization_id);
CREATE INDEX idx_email_threads_org ON email_threads(organization_id);
CREATE INDEX idx_email_threads_client ON email_threads(client_id);
CREATE INDEX idx_email_messages_thread ON email_messages(thread_id);
CREATE INDEX idx_email_messages_org ON email_messages(organization_id);
CREATE INDEX idx_email_messages_received ON email_messages(received_at);
CREATE INDEX idx_email_messages_invoice ON email_messages(linked_invoice_id);
CREATE INDEX idx_blockers_invoice ON blockers(invoice_id);
CREATE INDEX idx_blockers_org ON blockers(organization_id);
CREATE INDEX idx_ai_runs_org ON ai_runs(organization_id);
CREATE INDEX idx_ai_runs_trigger ON ai_runs(trigger_type, trigger_id);
CREATE INDEX idx_ai_suggestions_run ON ai_suggestions(ai_run_id);
CREATE INDEX idx_ai_suggestions_target ON ai_suggestions(target_type, target_id);

-- Tasks & Approvals
CREATE INDEX idx_tasks_org ON tasks(organization_id);
CREATE INDEX idx_tasks_invoice ON tasks(invoice_id);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due ON tasks(due_at);
CREATE INDEX idx_task_comments_task ON task_comments(task_id);
CREATE INDEX idx_approvals_org ON approvals(organization_id);
CREATE INDEX idx_approvals_target ON approvals(target_type, target_id);
CREATE INDEX idx_approvals_status ON approvals(status);

-- Payments
CREATE INDEX idx_payments_org ON payments(organization_id);
CREATE INDEX idx_payments_client ON payments(client_id);
CREATE INDEX idx_payments_received ON payments(received_at);
CREATE INDEX idx_payment_allocations_payment ON payment_allocations(payment_id);
CREATE INDEX idx_payment_allocations_invoice ON payment_allocations(invoice_id);
CREATE INDEX idx_remittance_payment ON remittance_records(payment_id);
CREATE INDEX idx_payment_promises_invoice ON payment_promises(invoice_id);
CREATE INDEX idx_analytics_snapshots_org ON analytics_snapshots(organization_id);
CREATE INDEX idx_analytics_snapshots_date ON analytics_snapshots(snapshot_date);
CREATE INDEX idx_client_metrics_org ON client_metrics(organization_id);
CREATE INDEX idx_client_metrics_client ON client_metrics(client_id);

-- Integrations
CREATE INDEX idx_integrations_org ON integrations(organization_id);
CREATE INDEX idx_webhook_events_integration ON webhook_events(integration_id);
CREATE INDEX idx_webhook_events_org ON webhook_events(organization_id);
CREATE INDEX idx_webhook_events_idempotency ON webhook_events(idempotency_key);
CREATE INDEX idx_sync_jobs_integration ON sync_jobs(integration_id);
CREATE INDEX idx_audit_logs_org ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_subscriptions_org ON subscriptions(organization_id);
CREATE INDEX idx_usage_records_org ON usage_records(organization_id);
CREATE INDEX idx_notifications_org_user ON notifications(organization_id, user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_idempotency_keys_org ON idempotency_keys(organization_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tenant-owned tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions_audit ENABLE ROW LEVEL SECURITY;

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirement_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_portal_profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_extractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_attachments ENABLE ROW LEVEL SECURITY;

ALTER TABLE email_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_policies ENABLE ROW LEVEL SECURITY;

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE remittance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_promises ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_metrics ENABLE ROW LEVEL SECURITY;

ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only access data from their organization(s)
-- Using a helper function for organization membership

CREATE OR REPLACE FUNCTION is_org_member(org_id UUID) RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM organization_members
        WHERE organization_id = org_id
        AND user_id = auth.uid()
        AND deactivated_at IS NULL
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION user_org_ids() RETURNS UUID[] AS $$
BEGIN
    RETURN (
        SELECT ARRAY_AGG(organization_id)
        FROM organization_members
        WHERE user_id = auth.uid()
        AND deactivated_at IS NULL
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Organizations: members can read their org, owners/admins can update
CREATE POLICY "org_read_member" ON organizations
    FOR SELECT USING (id IN (SELECT user_org_ids()));

CREATE POLICY "org_update_admin" ON organizations
    FOR UPDATE USING (
        id IN (SELECT user_org_ids()) AND
        EXISTS (
            SELECT 1 FROM organization_members
            WHERE organization_id = organizations.id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
            AND deactivated_at IS NULL
        )
    );

-- Organization members: users can see members of their orgs
CREATE POLICY "om_read_own_orgs" ON organization_members
    FOR SELECT USING (organization_id IN (SELECT user_org_ids()));

CREATE POLICY "om_manage_admin" ON organization_members
    FOR ALL USING (
        organization_id IN (SELECT user_org_ids()) AND
        EXISTS (
            SELECT 1 FROM organization_members
            WHERE organization_id = organization_members.organization_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
            AND deactivated_at IS NULL
        )
    );

-- Invitations: admins can manage, invited users can accept
CREATE POLICY "inv_read_admin" ON invitations
    FOR SELECT USING (
        organization_id IN (SELECT user_org_ids()) AND
        EXISTS (
            SELECT 1 FROM organization_members
            WHERE organization_id = invitations.organization_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
            AND deactivated_at IS NULL
        )
    );

CREATE POLICY "inv_accept_self" ON invitations
    FOR UPDATE USING (email = (SELECT email FROM users WHERE id = auth.uid()));

CREATE POLICY "inv_manage_admin" ON invitations
    FOR ALL USING (
        organization_id IN (SELECT user_org_ids()) AND
        EXISTS (
            SELECT 1 FROM organization_members
            WHERE organization_id = invitations.organization_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
            AND deactivated_at IS NULL
        )
    );

-- Generic policy for all tenant tables
DO $$
DECLARE
    tbl TEXT;
    tenant_tables TEXT[] := ARRAY[
        'clients', 'client_contacts', 'client_requirements', 'requirement_versions',
        'vendor_documents', 'document_verifications', 'client_portal_profiles',
        'invoices', 'invoice_items', 'invoice_files', 'invoice_extractions',
        'invoice_checks', 'invoice_events', 'purchase_orders', 'invoice_attachments',
        'email_connections', 'email_threads', 'email_messages', 'blockers',
        'ai_runs', 'ai_suggestions', 'tasks', 'task_comments', 'approvals',
        'automation_policies', 'payments', 'payment_allocations', 'remittance_records',
        'payment_promises', 'analytics_snapshots', 'client_metrics',
        'integrations', 'webhook_events', 'sync_jobs', 'audit_logs',
        'subscriptions', 'usage_records', 'notifications', 'idempotency_keys'
    ];
BEGIN
    FOREACH tbl IN ARRAY tenant_tables
    LOOP
        EXECUTE format('
            CREATE POLICY "%s_read_member" ON %s
                FOR SELECT USING (organization_id IN (SELECT user_org_ids()));
        ', tbl, tbl);

        EXECUTE format('
            CREATE POLICY "%s_write_member" ON %s
                FOR INSERT WITH CHECK (organization_id IN (SELECT user_org_ids()));
        ', tbl, tbl);

        EXECUTE format('
            CREATE POLICY "%s_update_member" ON %s
                FOR UPDATE USING (organization_id IN (SELECT user_org_ids()));
        ', tbl, tbl);

        EXECUTE format('
            CREATE POLICY "%s_delete_admin" ON %s
                FOR DELETE USING (
                    organization_id IN (SELECT user_org_ids()) AND
                    EXISTS (
                        SELECT 1 FROM organization_members
                        WHERE organization_id = %s.organization_id
                        AND user_id = auth.uid()
                        AND role IN (''owner'', ''admin'')
                        AND deactivated_at IS NULL
                    )
                );
        ', tbl, tbl, tbl);
    END LOOP;
END $$;

-- Users table: users can read their own profile, org members can see each other
CREATE POLICY "users_read_own" ON users
    FOR SELECT USING (id = auth.uid() OR id IN (
        SELECT user_id FROM organization_members
        WHERE organization_id IN (SELECT user_org_ids())
        AND deactivated_at IS NULL
    ));

CREATE POLICY "users_update_own" ON users
    FOR UPDATE USING (id = auth.uid());

-- Sessions audit: users can read their own, org admins can read all in org
CREATE POLICY "sessions_read_own" ON sessions_audit
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "sessions_read_admin" ON sessions_audit
    FOR SELECT USING (
        organization_id IN (SELECT user_org_ids()) AND
        EXISTS (
            SELECT 1 FROM organization_members
            WHERE organization_id = sessions_audit.organization_id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
            AND deactivated_at IS NULL
        )
    );

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables with updated_at column
DO $$
DECLARE
    tbl TEXT;
    tables_with_updated_at TEXT[] := ARRAY[
        'organizations', 'users', 'organization_members', 'invitations',
        'clients', 'client_contacts', 'client_requirements', 'vendor_documents',
        'client_portal_profiles', 'invoices', 'purchase_orders',
        'email_connections', 'email_threads', 'tasks', 'approvals',
        'automation_policies', 'payments', 'integrations', 'subscriptions'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables_with_updated_at
    LOOP
        EXECUTE format('
            CREATE TRIGGER update_%s_updated_at
                BEFORE UPDATE ON %s
                FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
        ', tbl, tbl);
    END LOOP;
END $$;

-- Invoice events trigger
CREATE OR REPLACE FUNCTION log_invoice_event()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO invoice_events (invoice_id, organization_id, event_type, new_status, actor_type, actor_id, actor_name, description)
        VALUES (NEW.id, NEW.organization_id, 'created', NEW.status, 'system', NULL, 'System', 'Invoice created');
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO invoice_events (invoice_id, organization_id, event_type, previous_status, new_status, actor_type, actor_id, actor_name, description)
        VALUES (NEW.id, NEW.organization_id, 'status_changed', OLD.status, NEW.status, 'user', COALESCE(NEW.approved_by, NEW.submitted_by), 'User', 'Status changed from ' || OLD.status || ' to ' || NEW.status);
        RETURN NEW;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_invoice_event
    AFTER INSERT OR UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION log_invoice_event();

-- Client requirement versions trigger
CREATE OR REPLACE FUNCTION log_requirement_version()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        INSERT INTO requirement_versions (requirement_id, organization_id, changed_by, previous_value, new_value)
        VALUES (NEW.id, NEW.organization_id, CURRENT_SETTING('app.current_user_id', TRUE)::UUID, to_jsonb(OLD), to_jsonb(NEW));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_requirement_version
    AFTER UPDATE ON client_requirements
    FOR EACH ROW EXECUTE FUNCTION log_requirement_version();

-- ============================================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================================

CREATE VIEW invoice_summary AS
SELECT
    i.id,
    i.organization_id,
    i.client_id,
    c.display_name AS client_name,
    i.invoice_number,
    i.amount,
    i.currency_code,
    i.status,
    i.invoice_date,
    i.due_date,
    i.days_overdue,
    i.readiness_score,
    i.pre_send_blocked,
    i.paid_amount,
    (i.amount - i.paid_amount) AS outstanding_amount,
    i.created_at,
    i.updated_at
FROM invoices i
JOIN clients c ON c.id = i.client_id;

CREATE VIEW client_readiness AS
SELECT
    c.id AS client_id,
    c.organization_id,
    c.display_name,
    COUNT(cr.id) AS total_requirements,
    COUNT(CASE WHEN cr.is_required THEN 1 END) AS required_count,
    COUNT(CASE WHEN cr.is_required AND dv.status = 'verified' THEN 1 END) AS verified_count,
    ROUND(
        100.0 * COUNT(CASE WHEN cr.is_required AND dv.status = 'verified' THEN 1 END) /
        NULLIF(COUNT(CASE WHEN cr.is_required THEN 1 END), 0)
    ) AS readiness_percentage
FROM clients c
LEFT JOIN client_requirements cr ON cr.client_id = c.id AND cr.is_active
LEFT JOIN document_verifications dv ON dv.client_id = c.id AND dv.status = 'verified'
GROUP BY c.id, c.organization_id, c.display_name;

CREATE VIEW overdue_invoices AS
SELECT * FROM invoice_summary
WHERE status NOT IN ('paid', 'cancelled', 'written_off')
AND days_overdue > 0
ORDER BY days_overdue DESC;

CREATE VIEW blocked_invoices AS
SELECT
    i.*,
    b.category AS blocker_category,
    b.severity AS blocker_severity,
    b.confidence AS blocker_confidence,
    b.suggested_action
FROM invoice_summary i
JOIN blockers b ON b.invoice_id = i.id
WHERE b.resolved_at IS NULL
ORDER BY b.severity DESC, b.detected_at ASC;

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;