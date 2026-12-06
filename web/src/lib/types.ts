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
