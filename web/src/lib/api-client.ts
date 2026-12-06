import { ActivityLog, InvoiceItem, PlaybookSettings, ToneMode } from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export interface WorkspaceSnapshot {
  settings: PlaybookSettings;
  invoices: InvoiceItem[];
  activities: ActivityLog[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed with ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function fetchWorkspace(): Promise<WorkspaceSnapshot> {
  return request<WorkspaceSnapshot>("/workspace");
}

export async function apiApproveInvoice(
  id: string,
  subject: string,
  body: string
): Promise<InvoiceItem> {
  return request<InvoiceItem>(`/invoices/${id}/approve`, {
    method: "POST",
    body: JSON.stringify({ subject, body }),
  });
}

export async function apiMarkInvoicePaid(id: string): Promise<InvoiceItem> {
  return request<InvoiceItem>(`/invoices/${id}/mark-paid`, {
    method: "POST",
  });
}

export async function apiRegenerateDraft(
  id: string,
  tone: ToneMode
): Promise<InvoiceItem> {
  return request<InvoiceItem>(`/invoices/${id}/regenerate`, {
    method: "POST",
    body: JSON.stringify({ tone }),
  });
}

export async function apiSimulateReply(
  id: string,
  replyText: string
): Promise<InvoiceItem> {
  return request<InvoiceItem>(`/invoices/${id}/simulate-reply`, {
    method: "POST",
    body: JSON.stringify({ replyText }),
  });
}

export async function apiImportCsv(
  csvText: string
): Promise<{ importedCount: number; invoices: InvoiceItem[] }> {
  return request<{ importedCount: number; invoices: InvoiceItem[] }>(
    "/invoices/import-csv",
    {
      method: "POST",
      body: JSON.stringify({ csvText }),
    }
  );
}

export async function apiAddManualInvoice(input: {
  invoiceNumber: string;
  clientName: string;
  contactName: string;
  contactEmail: string;
  amount: number;
  dueDate: string;
}): Promise<InvoiceItem> {
  return request<InvoiceItem>("/invoices", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiUpdateSettings(
  settings: PlaybookSettings
): Promise<PlaybookSettings> {
  return request<PlaybookSettings>("/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function apiResetWorkspace(): Promise<WorkspaceSnapshot> {
  return request<WorkspaceSnapshot>("/workspace/reset", {
    method: "POST",
  });
}

export async function apiRunAutopilot(): Promise<{ dispatchedCount: number }> {
  return request<{ dispatchedCount: number }>("/workspace/autopilot", {
    method: "POST",
  });
}

export async function apiUpdateChecklist(
  id: string,
  checklist: {
    poRequired: boolean;
    poVerified: boolean;
    apContactVerified: boolean;
    taxDocsOnFile: boolean;
    portalRegistered: boolean;
  }
): Promise<InvoiceItem> {
  return request<InvoiceItem>(`/invoices/${id}/checklist`, {
    method: "POST",
    body: JSON.stringify(checklist),
  });
}
