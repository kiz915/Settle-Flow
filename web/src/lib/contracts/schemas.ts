import { z } from "zod";

const DECIMAL_MONEY = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "Must be a valid decimal amount (e.g. 200000.00)");

export const CreateOrganizationSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  country: z.string().length(2).default("IN"),
  default_currency: z.string().length(3).default("INR"),
  business_type: z.string().min(2).max(64).default("b2b_agency"),
});

export const CreateClientSchema = z.object({
  name: z.string().min(2).max(160),
  contact_email: z.string().email().nullable().optional(),
  tax_id: z.string().max(64).nullable().optional(),
  payment_terms_days: z.number().int().min(0).max(365).default(30),
  portal_url: z.string().url().nullable().optional(),
});

export const CreateInvoiceDraftSchema = z.object({
  client_id: z.string().uuid(),
  invoice_number: z.string().min(1).max(64),
  currency: z.string().length(3).default("INR"),
  subtotal: DECIMAL_MONEY,
  tax_total: DECIMAL_MONEY,
  total: DECIMAL_MONEY,
  issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  po_number: z.string().max(64).nullable().optional(),
  description: z.string().max(1000).nullable().optional(),
});

export const ApprovalDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(1000).nullable().optional(),
});
