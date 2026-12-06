import { createClient as createSupabaseClient } from "@/lib/supabase";
import type {
  Organization,
  Client,
  ClientContact,
  ClientRequirement,
  VendorDocument,
  InvoiceItem,
  Task,
  Approval,
  Blocker,
  PlaybookSettings,
  ActivityLog,
} from "@/lib/types";

const supabase = createSupabaseClient();

// Helper to get current organization ID from context
async function getOrgId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: membership } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .is('deactivated_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return membership?.organization_id ?? null;
}

// ============================================================================
// ORGANIZATIONS
// ============================================================================

export async function getOrganization(orgId: string): Promise<Organization | null> {
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', orgId)
    .single();

  if (error) return null;
  return data as Organization;
}

export async function getUserOrganizations(): Promise<Organization[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('organization_members')
    .select(`
      organization_id,
      role,
      organizations (*)
    `)
    .eq('user_id', user.id)
    .is('deactivated_at', null);

  if (error) return [];
  return (data as unknown as Array<{ organizations: Organization }>).map(m => m.organizations);
}

export async function createOrganization(name: string, countryCode: string = 'IN', currencyCode: string = 'INR'): Promise<{ org: Organization | null; error: Error | null }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { org: null, error: new Error('Not authenticated') };

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);

  const { data: org, error } = await supabase
    .from('organizations')
    .insert({ name, slug, country_code: countryCode, currency_code: currencyCode })
    .select()
    .single();

  if (error || !org) return { org: null, error: error ?? new Error('Failed to create organization') };

  // Add creator as owner
  await supabase
    .from('organization_members')
    .insert({
      organization_id: org.id,
      user_id: user.id,
      role: 'owner',
      accepted_at: new Date().toISOString(),
    });

  return { org: org as Organization, error: null };
}

// ============================================================================
// CLIENTS
// ============================================================================

export async function getClients(): Promise<Client[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('organization_id', orgId)
    .eq('is_active', true)
    .order('display_name', { ascending: true });

  if (error) return [];
  return data as Client[];
}

export async function getClient(clientId: string): Promise<Client | null> {
  const orgId = await getOrgId();
  if (!orgId) return null;

  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .eq('organization_id', orgId)
    .single();

  if (error) return null;
  return data as Client;
}

export async function createClient(client: Omit<Client, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ client: Client | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { client: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('clients')
    .insert({ ...client, organization_id: orgId })
    .select()
    .single();

  if (error) return { client: null, error };
  return { client: data as Client, error: null };
}

export async function updateClient(clientId: string, updates: Partial<Client>): Promise<{ client: Client | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { client: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('clients')
    .update(updates)
    .eq('id', clientId)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return { client: null, error };
  return { client: data as Client, error: null };
}

export async function deleteClient(clientId: string): Promise<{ error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { error: new Error('No organization') };

  const { error } = await supabase
    .from('clients')
    .update({ is_active: false })
    .eq('id', clientId)
    .eq('organization_id', orgId);

  return { error };
}

// ============================================================================
// CLIENT CONTACTS
// ============================================================================

export async function getClientContacts(clientId: string): Promise<ClientContact[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  const { data, error } = await supabase
    .from('client_contacts')
    .select('*')
    .eq('client_id', clientId)
    .eq('organization_id', orgId)
    .order('is_primary_ap', { ascending: false })
    .order('full_name', { ascending: true });

  if (error) return [];
  return data as ClientContact[];
}

export async function createClientContact(contact: Omit<ClientContact, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ contact: ClientContact | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { contact: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('client_contacts')
    .insert({ ...contact, organization_id: orgId })
    .select()
    .single();

  if (error) return { contact: null, error };
  return { contact: data as ClientContact, error: null };
}

// ============================================================================
// CLIENT REQUIREMENTS
// ============================================================================

export async function getClientRequirements(clientId: string): Promise<ClientRequirement[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  const { data, error } = await supabase
    .from('client_requirements')
    .select('*')
    .eq('client_id', clientId)
    .eq('organization_id', orgId)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return [];
  return data as ClientRequirement[];
}

export async function createClientRequirement(req: Omit<ClientRequirement, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ requirement: ClientRequirement | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { requirement: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('client_requirements')
    .insert({ ...req, organization_id: orgId })
    .select()
    .single();

  if (error) return { requirement: null, error };
  return { requirement: data as ClientRequirement, error: null };
}

export async function updateClientRequirement(reqId: string, updates: Partial<ClientRequirement>): Promise<{ requirement: ClientRequirement | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { requirement: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('client_requirements')
    .update(updates)
    .eq('id', reqId)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return { requirement: null, error };
  return { requirement: data as ClientRequirement, error: null };
}

// ============================================================================
// VENDOR DOCUMENTS
// ============================================================================

export async function getVendorDocuments(): Promise<VendorDocument[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  const { data, error } = await supabase
    .from('vendor_documents')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (error) return [];
  return data as VendorDocument[];
}

export async function createVendorDocument(doc: Omit<VendorDocument, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ document: VendorDocument | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { document: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('vendor_documents')
    .insert({ ...doc, organization_id: orgId })
    .select()
    .single();

  if (error) return { document: null, error };
  return { document: data as VendorDocument, error: null };
}

// ============================================================================
// INVOICES
// ============================================================================

export async function getInvoices(filters?: { status?: string; clientId?: string; search?: string }): Promise<InvoiceItem[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  let query = supabase
    .from('invoices')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (filters?.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }
  if (filters?.clientId) {
    query = query.eq('client_id', filters.clientId);
  }

  const { data, error } = await query;
  if (error) return [];

  // Transform to match InvoiceItem interface
  type InvoiceRow = {
    id: string;
    invoice_number: string;
    amount: number | string;
    due_date: string;
    days_overdue: number;
    status: InvoiceItem["status"];
    blocker?: InvoiceItem["blocker"];
    po_number?: string;
    draft_subject?: string;
    draft_body?: string;
    draft_tone?: InvoiceItem["draftTone"];
    confidence?: number;
    paid_at?: string;
    po_required?: boolean;
    po_verified?: boolean;
    ap_contact_verified?: boolean;
    tax_docs_on_file?: boolean;
    portal_registered?: boolean;
    readiness_score?: number;
    pre_send_blocked?: boolean;
    human_action_task?: string;
  };
  return (data as unknown as InvoiceRow[]).map(inv => ({
    id: inv.id,
    invoiceNumber: inv.invoice_number,
    clientName: '', // Will be populated from client join
    contactName: '',
    contactEmail: '',
    amount: Number(inv.amount),
    dueDate: inv.due_date,
    daysOverdue: inv.days_overdue,
    status: inv.status,
    blocker: inv.blocker || 'general_nudge',
    poNumber: inv.po_number,
    draftSubject: inv.draft_subject || '',
    draftBody: inv.draft_body || '',
    draftTone: inv.draft_tone || 'polite',
    confidence: inv.confidence || 95,
    thread: [],
    paidAt: inv.paid_at,
    poRequired: inv.po_required,
    poVerified: inv.po_verified,
    apContactVerified: inv.ap_contact_verified,
    taxDocsOnFile: inv.tax_docs_on_file,
    portalRegistered: inv.portal_registered,
    readinessScore: inv.readiness_score,
    preSendBlocked: inv.pre_send_blocked,
    humanActionTask: inv.human_action_task,
  }));
}

export async function getInvoice(invoiceId: string): Promise<InvoiceItem | null> {
  const orgId = await getOrgId();
  if (!orgId) return null;

  const { data, error } = await supabase
    .from('invoices')
    .select(`
      *,
      client:clients(display_name, legal_name),
      contacts:client_contacts(full_name, email)
    `)
    .eq('id', invoiceId)
    .eq('organization_id', orgId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    invoiceNumber: data.invoice_number,
    clientName: data.client?.display_name || data.client?.legal_name || 'Unknown',
    contactName: data.contacts?.[0]?.full_name || 'AP Team',
    contactEmail: data.contacts?.[0]?.email || 'ap@client.com',
    amount: Number(data.amount),
    dueDate: data.due_date,
    daysOverdue: data.days_overdue,
    status: data.status,
    blocker: data.blocker || 'general_nudge',
    poNumber: data.po_number,
    draftSubject: data.draft_subject || '',
    draftBody: data.draft_body || '',
    draftTone: data.draft_tone || 'polite',
    confidence: data.confidence || 95,
    thread: [],
    paidAt: data.paid_at,
    poRequired: data.po_required,
    poVerified: data.po_verified,
    apContactVerified: data.ap_contact_verified,
    taxDocsOnFile: data.tax_docs_on_file,
    portalRegistered: data.portal_registered,
    readinessScore: data.readiness_score,
    preSendBlocked: data.pre_send_blocked,
    humanActionTask: data.human_action_task,
  };
}

export async function createInvoice(invoice: Partial<InvoiceItem> & { clientId: string }): Promise<{ invoice: InvoiceItem | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { invoice: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('invoices')
    .insert({
      organization_id: orgId,
      client_id: invoice.clientId,
      invoice_number: invoice.invoiceNumber,
      amount: invoice.amount,
      currency_code: 'INR',
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: invoice.dueDate,
      payment_terms_days: invoice.daysOverdue || 30,
      status: 'pending_approval',
      blocker: invoice.blocker || 'general_nudge',
      draft_subject: invoice.draftSubject,
      draft_body: invoice.draftBody,
      draft_tone: invoice.draftTone || 'polite',
      confidence: invoice.confidence || 95,
      po_required: invoice.poRequired ?? true,
      po_verified: invoice.poVerified ?? false,
      ap_contact_verified: invoice.apContactVerified ?? true,
      tax_docs_on_file: invoice.taxDocsOnFile ?? true,
      portal_registered: invoice.portalRegistered ?? true,
      readiness_score: invoice.readinessScore || 75,
      pre_send_blocked: invoice.preSendBlocked ?? true,
      human_action_task: invoice.humanActionTask,
    })
    .select()
    .single();

  if (error) return { invoice: null, error };
  return { invoice: await getInvoice(data.id), error: null };
}

export async function updateInvoice(invoiceId: string, updates: Partial<InvoiceItem>): Promise<{ invoice: InvoiceItem | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { invoice: null, error: new Error('No organization') };

  const dbUpdates: Record<string, unknown> = {};
  if (updates.invoiceNumber) dbUpdates.invoice_number = updates.invoiceNumber;
  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.dueDate) dbUpdates.due_date = updates.dueDate;
  if (updates.status) dbUpdates.status = updates.status;
  if (updates.blocker) dbUpdates.blocker = updates.blocker;
  if (updates.draftSubject) dbUpdates.draft_subject = updates.draftSubject;
  if (updates.draftBody) dbUpdates.draft_body = updates.draftBody;
  if (updates.draftTone) dbUpdates.draft_tone = updates.draftTone;
  if (updates.confidence !== undefined) dbUpdates.confidence = updates.confidence;
  if (updates.poRequired !== undefined) dbUpdates.po_required = updates.poRequired;
  if (updates.poVerified !== undefined) dbUpdates.po_verified = updates.poVerified;
  if (updates.apContactVerified !== undefined) dbUpdates.ap_contact_verified = updates.apContactVerified;
  if (updates.taxDocsOnFile !== undefined) dbUpdates.tax_docs_on_file = updates.taxDocsOnFile;
  if (updates.portalRegistered !== undefined) dbUpdates.portal_registered = updates.portalRegistered;
  if (updates.readinessScore !== undefined) dbUpdates.readiness_score = updates.readinessScore;
  if (updates.preSendBlocked !== undefined) dbUpdates.pre_send_blocked = updates.preSendBlocked;
  if (updates.humanActionTask !== undefined) dbUpdates.human_action_task = updates.humanActionTask;
  if (updates.paidAt) dbUpdates.paid_at = updates.paidAt;
  if (updates.paidAmount !== undefined) dbUpdates.paid_amount = updates.paidAmount;

  const { data, error } = await supabase
    .from('invoices')
    .update(dbUpdates)
    .eq('id', invoiceId)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return { invoice: null, error };
  return { invoice: await getInvoice(data.id), error: null };
}

// ============================================================================
// TASKS
// ============================================================================

export async function getTasks(filters?: { status?: string; invoiceId?: string; assignedTo?: string }): Promise<Task[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  let query = supabase
    .from('tasks')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.invoiceId) query = query.eq('invoice_id', filters.invoiceId);
  if (filters?.assignedTo) query = query.eq('assigned_to', filters.assignedTo);

  const { data, error } = await query;
  if (error) return [];
  return data as Task[];
}

export async function createTask(task: Omit<Task, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ task: Task | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { task: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('tasks')
    .insert({ ...task, organization_id: orgId })
    .select()
    .single();

  if (error) return { task: null, error };
  return { task: data as Task, error: null };
}

export async function updateTask(taskId: string, updates: Partial<Task>): Promise<{ task: Task | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { task: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return { task: null, error };
  return { task: data as Task, error: null };
}

// ============================================================================
// APPROVALS
// ============================================================================

export async function getApprovals(filters?: { status?: string }): Promise<Approval[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  let query = supabase
    .from('approvals')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);

  const { data, error } = await query;
  if (error) return [];
  return data as Approval[];
}

export async function createApproval(approval: Omit<Approval, 'id' | 'organization_id' | 'created_at' | 'updated_at'>): Promise<{ approval: Approval | null; error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { approval: null, error: new Error('No organization') };

  const { data, error } = await supabase
    .from('approvals')
    .insert({ ...approval, organization_id: orgId })
    .select()
    .single();

  if (error) return { approval: null, error };
  return { approval: data as Approval, error: null };
}

// ============================================================================
// BLOCKERS
// ============================================================================

export async function getBlockers(filters?: { invoiceId?: string; resolved?: boolean }): Promise<Blocker[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  let query = supabase
    .from('blockers')
    .select('*')
    .eq('organization_id', orgId)
    .order('detected_at', { ascending: false });

  if (filters?.invoiceId) query = query.eq('invoice_id', filters.invoiceId);
  if (filters?.resolved !== undefined) {
    if (filters.resolved) query = query.not('resolved_at', 'is', null);
    else query = query.is('resolved_at', null);
  }

  const { data, error } = await query;
  if (error) return [];
  return data as Blocker[];
}

// ============================================================================
// SETTINGS
// ============================================================================

export async function getPlaybookSettings(): Promise<PlaybookSettings | null> {
  const orgId = await getOrgId();
  if (!orgId) return null;

  const { data, error } = await supabase
    .from('organizations')
    .select('settings')
    .eq('id', orgId)
    .single();

  if (error || !data?.settings) return null;

  const s = data.settings;
  return {
    companyName: s.companyName || '',
    senderName: s.senderName || '',
    senderTitle: s.senderTitle || '',
    paymentLinkBase: s.paymentLinkBase || '',
    w9Link: s.w9Link || '',
    coiLink: s.coiLink || '',
    autoFlagDisputes: s.autoFlagDisputes ?? true,
    requireOneClickApproval: s.requireOneClickApproval ?? true,
  };
}

export async function updatePlaybookSettings(settings: PlaybookSettings): Promise<{ error: Error | null }> {
  const orgId = await getOrgId();
  if (!orgId) return { error: new Error('No organization') };

  const { error } = await supabase
    .from('organizations')
    .update({ settings })
    .eq('id', orgId);

  return { error };
}

// ============================================================================
// ACTIVITY LOG (from invoice_events)
// ============================================================================

export async function getActivityLog(limit: number = 20): Promise<ActivityLog[]> {
  const orgId = await getOrgId();
  if (!orgId) return [];

  const { data, error } = await supabase
    .from('invoice_events')
    .select(`
      *,
      invoice:invoices(invoice_number, amount, client:clients(display_name))
    `)
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return [];

  type EventRow = {
    id: string;
    created_at: string;
    event_type: string;
    new_status?: string;
    description?: string;
    invoice?: {
      invoice_number?: string;
      amount?: number | string;
      client?: { display_name?: string };
    };
  };
  return (data as unknown as EventRow[]).map(e => ({
    id: e.id,
    timestamp: e.created_at,
    type: e.event_type === 'status_changed' && e.new_status === 'paid' ? 'paid' :
          e.event_type === 'status_changed' && e.new_status === 'approved' ? 'approved' :
          e.event_type === 'created' ? 'imported' : 'reply_received',
    title: e.description || `${e.event_type} on ${e.invoice?.invoice_number}`,
    detail: e.invoice?.client?.display_name || '',
    amount: e.invoice?.amount ? Number(e.invoice.amount) : undefined,
  }));
}