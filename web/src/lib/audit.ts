import { InvoiceItem } from "./types";

export interface AuditEntry {
  id: string;
  timestamp: string;
  invoiceId: string;
  invoiceNumber: string;
  action: "checklist_update" | "human_task_update" | "draft_approved" | "mark_paid" | "tone_change" | "simulate_reply";
  userId?: string;
  userName?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

const AUDIT_STORAGE_KEY = "settleflow_audit_log_v1";
const MAX_AUDIT_ENTRIES = 500;

function generateId(): string {
  return `audit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function logAudit(entry: Omit<AuditEntry, "id" | "timestamp">): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    const existing: AuditEntry[] = raw ? JSON.parse(raw) : [];
    const newEntry: AuditEntry = {
      ...entry,
      id: generateId(),
      timestamp: new Date().toISOString(),
    };
    const updated = [newEntry, ...existing].slice(0, MAX_AUDIT_ENTRIES);
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function getAuditLog(invoiceId?: string): AuditEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    const entries: AuditEntry[] = raw ? JSON.parse(raw) : [];
    if (invoiceId) {
      return entries.filter((e) => e.invoiceId === invoiceId);
    }
    return entries;
  } catch {
    return [];
  }
}

export function logChecklistUpdate(
  invoice: InvoiceItem,
  checklist: {
    poRequired: boolean;
    poVerified: boolean;
    apContactVerified: boolean;
    taxDocsOnFile: boolean;
    portalRegistered: boolean;
  }
): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "checklist_update",
    before: {
      poVerified: invoice.poVerified,
      apContactVerified: invoice.apContactVerified,
      taxDocsOnFile: invoice.taxDocsOnFile,
      portalRegistered: invoice.portalRegistered,
      readinessScore: invoice.readinessScore,
    },
    after: {
      poVerified: checklist.poVerified,
      apContactVerified: checklist.apContactVerified,
      taxDocsOnFile: checklist.taxDocsOnFile,
      portalRegistered: checklist.portalRegistered,
    },
  });
}

export function logHumanTaskUpdate(invoice: InvoiceItem, newTask: string | undefined): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "human_task_update",
    before: { humanActionTask: invoice.humanActionTask },
    after: { humanActionTask: newTask },
  });
}

export function logDraftApproved(invoice: InvoiceItem, subject: string, body: string): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "draft_approved",
    before: { status: invoice.status },
    after: { status: "sent", subject, bodyLength: body.length },
    metadata: { amount: invoice.amount },
  });
}

export function logMarkPaid(invoice: InvoiceItem): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "mark_paid",
    before: { status: invoice.status },
    after: { status: "paid" },
    metadata: { amount: invoice.amount },
  });
}

export function logToneChange(invoice: InvoiceItem, newTone: string): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "tone_change",
    before: { draftTone: invoice.draftTone },
    after: { draftTone: newTone },
  });
}

export function logSimulateReply(invoice: InvoiceItem, replyText: string, detectedBlocker: string): void {
  logAudit({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    action: "simulate_reply",
    before: { blocker: invoice.blocker },
    after: { blocker: detectedBlocker },
    metadata: { replyPreview: replyText.slice(0, 100) },
  });
}