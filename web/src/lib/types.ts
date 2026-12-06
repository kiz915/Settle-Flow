export type BlockerType =
  | "missing_po"
  | "resend_w9"
  | "wrong_contact"
  | "payment_schedule"
  | "general_nudge"
  | "dispute_flagged";

export type InvoiceStatus =
  | "overdue"
  | "pending_approval"
  | "sent"
  | "replied"
  | "paid"
  | "escalated";

export type ToneMode = "polite" | "firm" | "executive";

export type OrgRole = "owner" | "admin" | "finance_manager" | "ar_specialist" | "account_manager" | "viewer" | "external_auditor";

export interface ThreadMessage {
  id: string;
  sender: "vendor" | "client_ap" | "ai_system";
  senderName: string;
  timestamp: string;
  body: string;
  blockerDetected?: BlockerType;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  clientName: string;
  contactName: string;
  contactEmail: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  status: InvoiceStatus;
  blocker: BlockerType;
  poNumber?: string;
  draftSubject: string;
  draftBody: string;
  draftTone: ToneMode;
  confidence: number;
  thread: ThreadMessage[];
  paidAt?: string;
  paidAmount?: number;
  poRequired?: boolean;
  poVerified?: boolean;
  apContactVerified?: boolean;
  taxDocsOnFile?: boolean;
  portalRegistered?: boolean;
  readinessScore?: number;
  preSendBlocked?: boolean;
  humanActionTask?: string;
}

export interface PlaybookSettings {
  companyName: string;
  senderName: string;
  senderTitle: string;
  paymentLinkBase: string;
  w9Link: string;
  coiLink: string;
  autoFlagDisputes: boolean;
  requireOneClickApproval: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: "approved" | "paid" | "reply_received" | "dispute_flagged" | "imported";
  title: string;
  detail: string;
  amount?: number;
}

// Supabase types
export interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  timezone?: string;
  locale?: string;
  created_at: string;
  updated_at: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: User;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  country_code: string;
  currency_code: string;
  business_type?: string;
  timezone: string;
  logo_url?: string;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrgRole;
  invited_by?: string;
  invited_at: string;
  accepted_at?: string;
  deactivated_at?: string;
  organization?: Organization;
}

export interface Client {
  id: string;
  organization_id: string;
  code?: string;
  legal_name: string;
  display_name?: string;
  country_code: string;
  billing_address?: Record<string, unknown>;
  shipping_address?: Record<string, unknown>;
  tax_id?: string;
  tax_id_type?: string;
  payment_terms?: string;
  payment_terms_days: number;
  billing_currency: string;
  submission_method?: string;
  portal_url?: string;
  portal_instructions?: string;
  cutoff_day_of_week?: number;
  cutoff_time?: string;
  timezone: string;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ClientContact {
  id: string;
  client_id: string;
  organization_id: string;
  full_name: string;
  email: string;
  phone?: string;
  role?: string;
  department?: string;
  is_primary_ap: boolean;
  is_verified: boolean;
  verified_at?: string;
  verified_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ClientRequirement {
  id: string;
  client_id: string;
  organization_id: string;
  requirement_type: string;
  requirement_key: string;
  label: string;
  description?: string;
  is_required: boolean;
  validation_regex?: string;
  validation_message?: string;
  depends_on_requirement_id?: string;
  applies_to_amount_above?: number;
  applies_to_currencies?: string[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface VendorDocument {
  id: string;
  organization_id: string;
  category: string;
  document_type: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  checksum: string;
  issued_by?: string;
  issued_at?: string;
  expires_at?: string;
  status: string;
  verified_at?: string;
  verified_by?: string;
  rejection_reason?: string;
  version: number;
  previous_version_id?: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  organization_id: string;
  invoice_id?: string;
  client_id?: string;
  blocker_id?: string;
  title: string;
  description?: string;
  priority: string;
  status: string;
  assigned_to?: string;
  assigned_by?: string;
  due_at?: string;
  started_at?: string;
  completed_at?: string;
  completed_by?: string;
  completion_evidence?: string;
  parent_task_id?: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Approval {
  id: string;
  organization_id: string;
  approval_type: string;
  target_type: string;
  target_id: string;
  requested_by: string;
  approvers: string[];
  required_approvals: number;
  current_approvals: number;
  status: string;
  payload: Record<string, unknown>;
  previous_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  decided_at?: string;
  decided_by?: string;
  decision_notes?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Blocker {
  id: string;
  organization_id: string;
  invoice_id: string;
  email_message_id?: string;
  category: BlockerType;
  severity: string;
  confidence: number;
  evidence: unknown[];
  suggested_action?: string;
  requires_human_approval: boolean;
  draft_required: boolean;
  detected_by: string;
  detected_at: string;
  resolved_at?: string;
  resolved_by?: string;
  resolution_notes?: string;
  metadata: Record<string, unknown>;
}
