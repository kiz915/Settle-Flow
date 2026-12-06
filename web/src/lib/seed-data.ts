import { generateReplyDraft } from "./ai-engine";
import { ActivityLog, InvoiceItem, PlaybookSettings } from "./types";

export const DEFAULT_SETTINGS: PlaybookSettings = {
  companyName: "Apex Digital Studio",
  senderName: "Alex Rivera",
  senderTitle: "Finance & Operations",
  paymentLinkBase: "https://pay.apexstudio.io/inv",
  w9Link: "https://docs.apexstudio.io/w9-2026.pdf",
  coiLink: "https://docs.apexstudio.io/coi-2026.pdf",
  autoFlagDisputes: true,
  requireOneClickApproval: true,
};

export const SAMPLE_CSV = `invoice_number,client_name,contact_name,contact_email,amount,due_date
INV-4091,Northstar Logistics,Sarah Jenkins,ap@northstarlogistics.com,6400,2026-11-12
INV-4098,Vanguard Health Tech,Marcus Vance,billing@vanguardht.io,11250,2026-11-04
INV-4103,Crestline Staffing,Elena Rostova,finance@crestlinestaffing.com,4800,2026-11-19`;

export function createSeedInvoices(settings: PlaybookSettings): InvoiceItem[] {
  const baseItems: Omit<InvoiceItem, "draftSubject" | "draftBody" | "confidence">[] = [
    {
      id: "inv-1",
      invoiceNumber: "INV-4082",
      clientName: "Meridian Freight Systems",
      contactName: "Claire Bennett",
      contactEmail: "ap@meridianfreight.com",
      amount: 8450,
      dueDate: "2026-11-14",
      daysOverdue: 21,
      status: "pending_approval",
      blocker: "resend_w9",
      draftTone: "polite",
      thread: [
        {
          id: "t-1",
          sender: "vendor",
          senderName: "Alex Rivera",
          timestamp: "3 days ago",
          body: "Hi Claire, checking in on INV-4082 ($8,450) which came due Nov 14. Let us know if you need anything to clear it.",
        },
        {
          id: "t-2",
          sender: "client_ap",
          senderName: "Claire Bennett (AP)",
          timestamp: "2 hours ago",
          blockerDetected: "resend_w9",
          body: "Hi Alex — our AP portal locked your vendor profile because your 2026 W-9 and COI aren't attached. Can you resend those?",
        },
      ],
    },
    {
      id: "inv-2",
      invoiceNumber: "INV-4076",
      clientName: "Kestrel Cloud MSP",
      contactName: "David Chen",
      contactEmail: "dchen@kestrelmsp.io",
      amount: 14200,
      dueDate: "2026-11-06",
      daysOverdue: 29,
      status: "pending_approval",
      blocker: "missing_po",
      poNumber: "PO-8841",
      draftTone: "firm",
      thread: [
        {
          id: "t-3",
          sender: "vendor",
          senderName: "Alex Rivera",
          timestamp: "5 days ago",
          body: "Hi David, following up on INV-4076 ($14,200) due Nov 6.",
        },
        {
          id: "t-4",
          sender: "client_ap",
          senderName: "David Chen (Controller)",
          timestamp: "Yesterday",
          blockerDetected: "missing_po",
          body: "Our ERP rejected INV-4076 because it doesn't list a purchase order number. Please confirm PO #8841 on the thread.",
        },
      ],
    },
    {
      id: "inv-3",
      invoiceNumber: "INV-4089",
      clientName: "Strata Recruiting Group",
      contactName: "Priya Nair",
      contactEmail: "priya@stratarecruiting.com",
      amount: 5900,
      dueDate: "2026-11-20",
      daysOverdue: 15,
      status: "pending_approval",
      blocker: "payment_schedule",
      draftTone: "polite",
      thread: [
        {
          id: "t-5",
          sender: "client_ap",
          senderName: "Priya Nair",
          timestamp: "4 hours ago",
          blockerDetected: "payment_schedule",
          body: "Got this! We're batching our ACH run this Friday—should hit your account early next week.",
        },
      ],
    },
    {
      id: "inv-4",
      invoiceNumber: "INV-4064",
      clientName: "Boreal Manufacturing",
      contactName: "Tomoko Sato",
      contactEmail: "tsato@borealmfg.com",
      amount: 19500,
      dueDate: "2026-10-28",
      daysOverdue: 38,
      status: "escalated",
      blocker: "dispute_flagged",
      draftTone: "polite",
      thread: [
        {
          id: "t-6",
          sender: "client_ap",
          senderName: "Tomoko Sato",
          timestamp: "1 day ago",
          blockerDetected: "dispute_flagged",
          body: "Holding payment—our ops VP mentioned the Q4 analytics deliverable was incomplete. Need to resolve that before releasing $19,500.",
        },
      ],
    },
    {
      id: "inv-5",
      invoiceNumber: "INV-4051",
      clientName: "Halcyon Biotech Ops",
      contactName: "Jordan Miller",
      contactEmail: "ap@halcyonops.com",
      amount: 11800,
      dueDate: "2026-10-30",
      daysOverdue: 0,
      status: "paid",
      blocker: "general_nudge",
      draftTone: "polite",
      paidAt: "2 days ago",
      thread: [
        {
          id: "t-7",
          sender: "vendor",
          senderName: "SettleFlow (Approved)",
          timestamp: "4 days ago",
          body: "Sent W-9 + direct ACH link for INV-4051 ($11,800).",
        },
        {
          id: "t-8",
          sender: "ai_system",
          senderName: "Stripe / ACH Webhook",
          timestamp: "2 days ago",
          body: "Payment settled: $11,800 received via ACH.",
        },
      ],
    },
    {
      id: "inv-6",
      invoiceNumber: "INV-4058",
      clientName: "Redwood Commercial",
      contactName: "Hannah Brooks",
      contactEmail: "hbrooks@redwoodcre.com",
      amount: 7600,
      dueDate: "2026-11-02",
      daysOverdue: 0,
      status: "paid",
      blocker: "missing_po",
      draftTone: "polite",
      paidAt: "5 days ago",
      thread: [
        {
          id: "t-9",
          sender: "ai_system",
          senderName: "Stripe / ACH Webhook",
          timestamp: "5 days ago",
          body: "Payment settled: $7,600 received via ACH after PO# confirmation.",
        },
      ],
    },
  ];

  return baseItems.map((item) => {
    const draft = generateReplyDraft(item, item.draftTone, settings);
    const poVerified = Boolean(item.poNumber);
    const apContactVerified = item.blocker !== "wrong_contact";
    const taxDocsOnFile = item.blocker !== "resend_w9";
    const portalRegistered = item.blocker !== "resend_w9";
    const passed = [poVerified, apContactVerified, taxDocsOnFile, portalRegistered].filter(Boolean).length;
    const readinessScore = Math.round((passed * 100) / 4);
    const humanActionTask =
      item.blocker === "dispute_flagged"
        ? "URGENT: Review deliverable/quality dispute with delivery lead before any follow-up."
        : !poVerified
          ? "Ask your account manager to confirm the client's PO# with their project sponsor."
          : !taxDocsOnFile
            ? "Verify & attach signed W-9 / GST / TDS certificate manually (never auto-sent)."
            : "Safe-20% Auto-Eligible: Confirm ACH/NEFT settlement on scheduled pay-run date.";
    return {
      ...item,
      draftSubject: draft.subject,
      draftBody: draft.body,
      confidence: draft.confidence,
      poRequired: true,
      poVerified,
      apContactVerified,
      taxDocsOnFile,
      portalRegistered,
      readinessScore,
      preSendBlocked: readinessScore < 100,
      humanActionTask,
    };
  });
}

export const SEED_ACTIVITIES: ActivityLog[] = [
  {
    id: "act-1",
    timestamp: "2 hours ago",
    type: "reply_received",
    title: "W-9 blocker detected on INV-4082",
    detail: "Meridian Freight AP requested 2026 W-9 & COI. Reply drafted (98% confidence).",
    amount: 8450,
  },
  {
    id: "act-2",
    timestamp: "4 hours ago",
    type: "reply_received",
    title: "Pay run scheduled on INV-4089",
    detail: "Strata Recruiting confirmed Friday ACH batch.",
    amount: 5900,
  },
  {
    id: "act-3",
    timestamp: "1 day ago",
    type: "dispute_flagged",
    title: "Quality dispute flagged — automation paused",
    detail: "Boreal Manufacturing (INV-4064) requires founder review.",
    amount: 19500,
  },
  {
    id: "act-4",
    timestamp: "2 days ago",
    type: "paid",
    title: "INV-4051 settled via ACH",
    detail: "Halcyon Biotech Ops paid in full 3 days after W-9 resend.",
    amount: 11800,
  },
];
