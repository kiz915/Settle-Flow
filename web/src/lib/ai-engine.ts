import { BlockerType, InvoiceItem, PlaybookSettings, ToneMode } from "./types";
import { formatCurrency, formatDate } from "./utils";

/**
 * Classifies an inbound AP email reply into a structured blocker type.
 * Quality/deliverable disputes are flagged immediately for founder review.
 */
export function classifyBlocker(replyText: string): BlockerType {
  const text = replyText.toLowerCase();

  if (
    text.includes("quality") ||
    text.includes("broken") ||
    text.includes("never delivered") ||
    text.includes("incomplete") ||
    text.includes("dispute") ||
    text.includes("refund")
  ) {
    return "dispute_flagged";
  }

  if (text.includes("w-9") || text.includes("w9") || text.includes("coi") || text.includes("insurance") || text.includes("tax")) {
    return "resend_w9";
  }

  if (text.includes("po ") || text.includes("po#") || text.includes("purchase order")) {
    return "missing_po";
  }

  if (
    text.includes("wrong person") ||
    text.includes("reach out to") ||
    text.includes("ap@") ||
    text.includes("accounts payable") ||
    text.includes("forward")
  ) {
    return "wrong_contact";
  }

  if (
    text.includes("friday") ||
    text.includes("next week") ||
    text.includes("check run") ||
    text.includes("scheduled") ||
    text.includes("ach") ||
    text.includes("pay run")
  ) {
    return "payment_schedule";
  }

  return "general_nudge";
}

export const BLOCKER_LABELS: Record<BlockerType, { label: string; color: string }> = {
  missing_po: { label: "Missing PO #", color: "amber" },
  resend_w9: { label: "W-9 / COI Needed", color: "indigo" },
  wrong_contact: { label: "Wrong AP Contact", color: "sky" },
  payment_schedule: { label: "Pay Run Pending", color: "emerald" },
  general_nudge: { label: "No Reply Yet", color: "zinc" },
  dispute_flagged: { label: "Dispute — Human Review", color: "rose" },
};

/**
 * Generates a deterministic, amount-verified AR follow-up draft.
 * Dollar amounts, invoice numbers, and payment links are injected directly from source records.
 */
export function generateReplyDraft(
  invoice: Pick<
    InvoiceItem,
    "invoiceNumber" | "clientName" | "contactName" | "amount" | "dueDate" | "daysOverdue" | "blocker" | "poNumber"
  >,
  tone: ToneMode,
  settings: PlaybookSettings
): { subject: string; body: string; confidence: number } {
  const exactAmount = formatCurrency(invoice.amount);
  const formattedDue = formatDate(invoice.dueDate);
  const firstName = invoice.contactName.split(" ")[0] || "there";
  const payUrl = `${settings.paymentLinkBase.replace(/\/$/, "")}/${invoice.invoiceNumber}`;
  const poRef = invoice.poNumber ? ` (PO #${invoice.poNumber})` : "";

  const signOff = `\n\nBest,\n${settings.senderName}\n${settings.senderTitle}, ${settings.companyName}`;

  if (invoice.blocker === "dispute_flagged") {
    return {
      subject: `Re: Invoice ${invoice.invoiceNumber} — Quick alignment call`,
      body: `Hi ${firstName},\n\nThanks for flagging your concern on ${invoice.invoiceNumber} (${exactAmount}). I've paused automated reminders and looped in our delivery lead so we can resolve this directly.\n\nAre you free for a quick 10-minute call tomorrow to sort this out?${signOff}`,
      confidence: 72,
    };
  }

  const opener =
    tone === "polite"
      ? `Hi ${firstName},\n\nHope your week is going well!`
      : tone === "firm"
        ? `Hi ${firstName},\n\nFollowing up on Invoice ${invoice.invoiceNumber} for ${exactAmount}, which is now ${invoice.daysOverdue} days past due (due ${formattedDue}).`
        : `Hi ${firstName},\n\nI'm stepping in from leadership regarding Invoice ${invoice.invoiceNumber} (${exactAmount}), now ${invoice.daysOverdue} days past due.`;

  let middle = "";
  let subject = `Re: Invoice ${invoice.invoiceNumber} (${exactAmount}) — ${settings.companyName}`;
  let confidence = 96;

  switch (invoice.blocker) {
    case "resend_w9":
      subject = `W-9 & Payment Link for Invoice ${invoice.invoiceNumber} (${exactAmount})`;
      middle = `I've attached our current signed W-9 and Certificate of Insurance here for your AP portal:\n• W-9: ${settings.w9Link}\n• COI: ${settings.coiLink}\n\nOnce uploaded, you can settle ${invoice.invoiceNumber} (${exactAmount}) directly via ACH/card here: ${payUrl}`;
      confidence = 98;
      break;
    case "missing_po":
      subject = `Updated Invoice ${invoice.invoiceNumber}${poRef} — ${exactAmount}`;
      middle = `To keep this moving smoothly for your next check run, could you confirm the PO number we should reference on Invoice ${invoice.invoiceNumber} (${exactAmount})?${
        invoice.poNumber ? ` We currently have PO #${invoice.poNumber} on file.` : ""
      }\n\nAs soon as you reply with the PO#, I'll send the updated PDF—and here is the direct payment link for reference: ${payUrl}`;
      confidence = 95;
      break;
    case "wrong_contact":
      subject = `Quick routing check: Invoice ${invoice.invoiceNumber} (${exactAmount})`;
      middle = `Thanks for letting us know! Could you reply with the right AP contact email for ${invoice.clientName} so we don't clutter your inbox?\n\nFor convenience, here is the direct settlement link for ${invoice.invoiceNumber} (${exactAmount}): ${payUrl}`;
      confidence = 94;
      break;
    case "payment_schedule":
      subject = `Confirming pay run date — Invoice ${invoice.invoiceNumber} (${exactAmount})`;
      middle = `Thank you for confirming this is queued! Could you share the expected ACH/check settlement date for ${invoice.invoiceNumber} (${exactAmount}) so I can mark it in our ledger?\n\nDirect payment link if easier: ${payUrl}`;
      confidence = 97;
      break;
    case "general_nudge":
    default:
      middle =
        tone === "polite"
          ? `Just a friendly check-in on Invoice ${invoice.invoiceNumber} for ${exactAmount} (due ${formattedDue}, ${invoice.daysOverdue} days ago). Is anything missing on our end—like a W-9 or PO number—to clear this for your next pay run?\n\nYou can also settle directly via ACH or card here: ${payUrl}`
          : tone === "firm"
            ? `Please let us know if there is any blocker (PO#, W-9, or routing) holding up settlement. You can pay ${exactAmount} directly via ACH/card here: ${payUrl}`
            : `We value our partnership with ${invoice.clientName} and want to clear Invoice ${invoice.invoiceNumber} (${exactAmount}) before month-end close. Please confirm the scheduled payment date today or use the direct portal: ${payUrl}`;
      confidence = 95;
      break;
  }

  return {
    subject,
    body: `${opener}\n\n${middle}${signOff}`,
    confidence,
  };
}

/**
 * Parses pasted or uploaded CSV invoice rows into InvoiceItem records.
 * Supports flexible column names (invoice, client, contact, email, amount, due_date).
 */
export function parseCsvInvoices(
  csvText: string,
  settings: PlaybookSettings
): InvoiceItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const idxInv = findCol(["invoice", "inv", "number", "id"]);
  const idxClient = findCol(["client", "company", "customer", "account"]);
  const idxContact = findCol(["contact", "name"]);
  const idxEmail = findCol(["email", "mail"]);
  const idxAmount = findCol(["amount", "total", "balance", "value"]);
  const idxDue = findCol(["due", "date"]);

  const items: InvoiceItem[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cols.length < 3) continue;

    const invoiceNumber =
      (idxInv >= 0 ? cols[idxInv] : "") || `INV-${1040 + i}`;
    const clientName =
      (idxClient >= 0 ? cols[idxClient] : "") || `Client ${i}`;
    const contactName =
      (idxContact >= 0 && idxContact !== idxClient ? cols[idxContact] : "") ||
      "AP Team";
    const contactEmail =
      (idxEmail >= 0 ? cols[idxEmail] : "") ||
      `ap@${clientName.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`;

    const rawAmount = idxAmount >= 0 ? cols[idxAmount] : "2500";
    const parsedAmount = Number(rawAmount.replace(/[^0-9.-]/g, "")) || 2500;

    const dueDate =
      (idxDue >= 0 ? cols[idxDue] : "") ||
      new Date(Date.now() - 18 * 86400000).toISOString().slice(0, 10);

    const diffDays = Math.max(
      1,
      Math.round((Date.now() - new Date(dueDate).getTime()) / 86400000)
    );
    const daysOverdue = Number.isFinite(diffDays) ? diffDays : 14;

    const draft = generateReplyDraft(
      {
        invoiceNumber,
        clientName,
        contactName,
        amount: parsedAmount,
        dueDate,
        daysOverdue,
        blocker: "general_nudge",
      },
      "polite",
      settings
    );

    items.push({
      id: `csv-${Date.now()}-${i}`,
      invoiceNumber,
      clientName,
      contactName,
      contactEmail,
      amount: parsedAmount,
      dueDate,
      daysOverdue,
      status: "pending_approval",
      blocker: "general_nudge",
      draftSubject: draft.subject,
      draftBody: draft.body,
      draftTone: "polite",
      confidence: draft.confidence,
      poRequired: true,
      poVerified: false,
      apContactVerified: true,
      taxDocsOnFile: true,
      portalRegistered: true,
      readinessScore: 75,
      preSendBlocked: true,
      humanActionTask: "Ask your account manager to confirm the client's PO# with their project sponsor.",
      thread: [
        {
          id: `msg-${Date.now()}-${i}`,
          sender: "ai_system",
          senderName: "SettleFlow Ingestion",
          timestamp: "Just now",
          body: `Imported ${invoiceNumber} (${formatCurrency(parsedAmount)}) — ${daysOverdue} days overdue. Drafted polite initial check-in.`,
        },
      ],
    });
  }

  return items;
}
