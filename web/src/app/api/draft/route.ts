import { NextResponse } from "next/server";
import { generateReplyDraft } from "@/lib/ai-engine";
import { InvoiceItem, PlaybookSettings, ToneMode } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { draftGenerationRateLimiter } from "@/lib/rate-limit";

interface DraftRequestBody {
  invoice: Pick<
    InvoiceItem,
    | "invoiceNumber"
    | "clientName"
    | "contactName"
    | "amount"
    | "dueDate"
    | "daysOverdue"
    | "blocker"
    | "poNumber"
  >;
  tone: ToneMode;
  settings: PlaybookSettings;
}

const VALID_TONES: ToneMode[] = ["polite", "firm", "executive"];
const VALID_BLOCKERS = [
  "missing_po",
  "resend_w9",
  "wrong_contact",
  "payment_schedule",
  "general_nudge",
  "dispute_flagged",
];

function validateInvoice(invoice: unknown): invoice is DraftRequestBody["invoice"] {
  if (!invoice || typeof invoice !== "object") return false;
  const inv = invoice as Record<string, unknown>;
  return (
    typeof inv.invoiceNumber === "string" &&
    inv.invoiceNumber.length > 0 &&
    inv.invoiceNumber.length <= 50 &&
    typeof inv.clientName === "string" &&
    inv.clientName.length > 0 &&
    inv.clientName.length <= 200 &&
    typeof inv.contactName === "string" &&
    inv.contactName.length <= 200 &&
    typeof inv.amount === "number" &&
    Number.isFinite(inv.amount) &&
    inv.amount > 0 &&
    inv.amount <= 10_000_000 &&
    typeof inv.dueDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate) &&
    typeof inv.daysOverdue === "number" &&
    Number.isInteger(inv.daysOverdue) &&
    inv.daysOverdue >= 0 &&
    inv.daysOverdue <= 365 &&
    typeof inv.blocker === "string" &&
    VALID_BLOCKERS.includes(inv.blocker) &&
    (inv.poNumber === undefined || (typeof inv.poNumber === "string" && inv.poNumber.length <= 50))
  );
}

function validateSettings(settings: unknown): settings is PlaybookSettings {
  if (!settings || typeof settings !== "object") return false;
  const s = settings as Record<string, unknown>;
  return (
    typeof s.companyName === "string" &&
    s.companyName.length > 0 &&
    s.companyName.length <= 200 &&
    typeof s.senderName === "string" &&
    s.senderName.length > 0 &&
    s.senderName.length <= 100 &&
    typeof s.senderTitle === "string" &&
    s.senderTitle.length <= 100 &&
    typeof s.paymentLinkBase === "string" &&
    s.paymentLinkBase.length > 0 &&
    s.paymentLinkBase.length <= 500 &&
    /^https?:\/\//.test(s.paymentLinkBase) &&
    typeof s.w9Link === "string" &&
    (s.w9Link === "" || /^https?:\/\//.test(s.w9Link)) &&
    typeof s.coiLink === "string" &&
    (s.coiLink === "" || /^https?:\/\//.test(s.coiLink)) &&
    typeof s.autoFlagDisputes === "boolean" &&
    typeof s.requireOneClickApproval === "boolean"
  );
}

function validateTone(tone: unknown): tone is ToneMode {
  return typeof tone === "string" && VALID_TONES.includes(tone as ToneMode);
}

function sanitizeString(str: string): string {
  return str
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .trim();
}

export async function POST(req: Request) {
  try {
    // Rate limiting by IP
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rateLimit = draftGenerationRateLimiter(ip);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait before generating more drafts." },
        { status: 429, headers: { "Retry-After": Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString() } }
      );
    }

    const body = (await req.json()) as DraftRequestBody;
    const { invoice, tone, settings } = body;

    if (!validateInvoice(invoice)) {
      return NextResponse.json(
        { error: "Invalid invoice payload: missing or invalid fields" },
        { status: 400 }
      );
    }

    if (!validateTone(tone)) {
      return NextResponse.json(
        { error: "Invalid tone: must be polite, firm, or executive" },
        { status: 400 }
      );
    }

    if (!validateSettings(settings)) {
      return NextResponse.json(
        { error: "Invalid settings payload" },
        { status: 400 }
      );
    }

    const sanitizedInvoice = {
      ...invoice,
      invoiceNumber: sanitizeString(invoice.invoiceNumber),
      clientName: sanitizeString(invoice.clientName),
      contactName: sanitizeString(invoice.contactName),
      poNumber: invoice.poNumber ? sanitizeString(invoice.poNumber) : undefined,
    };
    const sanitizedSettings = {
      ...settings,
      companyName: sanitizeString(settings.companyName),
      senderName: sanitizeString(settings.senderName),
      senderTitle: sanitizeString(settings.senderTitle),
    };

    const deterministic = generateReplyDraft(sanitizedInvoice, tone, sanitizedSettings);

    // Optional LLM enhancement if OPENAI_API_KEY is configured;
    // falls back cleanly to zero-cost deterministic engine.
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        ...deterministic,
        engine: "deterministic-local",
        verifiedAmount: formatCurrency(sanitizedInvoice.amount),
      });
    }

    const prompt = `Rewrite this B2B accounts receivable follow-up email to sound natural and human in a "${tone}" tone.
STRICT RULES:
- Keep the exact invoice number: ${sanitizedInvoice.invoiceNumber}
- Keep the exact amount: ${formatCurrency(sanitizedInvoice.amount)}
- Keep the exact payment link: ${sanitizedSettings.paymentLinkBase}/${sanitizedInvoice.invoiceNumber}
- Do not invent any dates, fees, or terms not present below.

Draft to polish:
Subject: ${deterministic.subject}
Body:
${deterministic.body}`;

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      }),
    });

    if (!aiRes.ok) {
      return NextResponse.json({
        ...deterministic,
        engine: "deterministic-fallback",
        verifiedAmount: formatCurrency(invoice.amount),
      });
    }

    const aiJson = (await aiRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = aiJson.choices?.[0]?.message?.content?.trim();

    // Verify deterministic guardrail: exact amount must appear in LLM output
    if (!content || !content.includes(formatCurrency(sanitizedInvoice.amount))) {
      return NextResponse.json({
        ...deterministic,
        engine: "deterministic-guardrail",
        verifiedAmount: formatCurrency(sanitizedInvoice.amount),
      });
    }

    const subjectMatch = content.match(/^Subject:\s*(.+)$/m);
    const subject = subjectMatch ? subjectMatch[1].trim() : deterministic.subject;
    const cleanedBody = content.replace(/^Subject:\s*.+\n*/m, "").replace(/^Body:\s*\n*/m, "").trim();

    return NextResponse.json({
      subject,
      body: cleanedBody,
      confidence: deterministic.confidence,
      engine: "openai-verified",
      verifiedAmount: formatCurrency(sanitizedInvoice.amount),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate draft" },
      { status: 500 }
    );
  }
}
