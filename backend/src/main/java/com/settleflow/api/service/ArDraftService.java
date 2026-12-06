package com.settleflow.api.service;

import com.settleflow.api.model.InvoiceEntity;
import com.settleflow.api.model.PlaybookSettingsEntity;
import com.settleflow.api.model.ThreadMessageEntity;
import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class ArDraftService {

    public record DraftResult(String subject, String body, int confidence) {}

    public String classifyBlocker(String replyText) {
        String text = replyText == null ? "" : replyText.toLowerCase(Locale.ROOT);

        if (text.contains("quality") || text.contains("broken") || text.contains("never delivered")
                || text.contains("incomplete") || text.contains("dispute") || text.contains("refund")) {
            return "dispute_flagged";
        }
        if (text.contains("w-9") || text.contains("w9") || text.contains("coi")
                || text.contains("insurance") || text.contains("tax")) {
            return "resend_w9";
        }
        if (text.contains("po ") || text.contains("po#") || text.contains("purchase order")) {
            return "missing_po";
        }
        if (text.contains("wrong person") || text.contains("reach out to") || text.contains("ap@")
                || text.contains("accounts payable") || text.contains("forward")) {
            return "wrong_contact";
        }
        if (text.contains("friday") || text.contains("next week") || text.contains("check run")
                || text.contains("scheduled") || text.contains("ach") || text.contains("pay run")) {
            return "payment_schedule";
        }
        return "general_nudge";
    }

    public String formatCurrency(double amount) {
        NumberFormat fmt = NumberFormat.getCurrencyInstance(Locale.US);
        fmt.setMaximumFractionDigits(0);
        return fmt.format(amount);
    }

    public DraftResult generateReplyDraft(InvoiceEntity invoice, String tone, PlaybookSettingsEntity settings) {
        String exactAmount = formatCurrency(invoice.getAmount());
        String contact = invoice.getContactName() != null && !invoice.getContactName().isBlank()
                ? invoice.getContactName().split(" ")[0]
                : "there";
        String baseUrl = settings.getPaymentLinkBase() != null
                ? settings.getPaymentLinkBase().replaceAll("/$", "")
                : "https://pay.settleflow.ai/inv";
        String payUrl = baseUrl + "/" + invoice.getInvoiceNumber();
        String poRef = invoice.getPoNumber() != null && !invoice.getPoNumber().isBlank()
                ? " (PO #" + invoice.getPoNumber() + ")"
                : "";
        String signOff = "\n\nBest,\n" + settings.getSenderName() + "\n"
                + settings.getSenderTitle() + ", " + settings.getCompanyName();

        String blocker = invoice.getBlocker() != null ? invoice.getBlocker() : "general_nudge";

        if ("dispute_flagged".equals(blocker)) {
            return new DraftResult(
                    "Re: Invoice " + invoice.getInvoiceNumber() + " — Quick alignment call",
                    "Hi " + contact + ",\n\nThanks for flagging your concern on "
                            + invoice.getInvoiceNumber() + " (" + exactAmount + "). "
                            + "I've paused automated reminders and looped in our delivery lead so we can resolve this directly.\n\n"
                            + "Are you free for a quick 10-minute call tomorrow to sort this out?" + signOff,
                    72
            );
        }

        String opener;
        if ("firm".equals(tone)) {
            opener = "Hi " + contact + ",\n\nFollowing up on Invoice " + invoice.getInvoiceNumber()
                    + " for " + exactAmount + ", which is now " + invoice.getDaysOverdue()
                    + " days past due (due " + invoice.getDueDate() + ").";
        } else if ("executive".equals(tone)) {
            opener = "Hi " + contact + ",\n\nI'm stepping in from leadership regarding Invoice "
                    + invoice.getInvoiceNumber() + " (" + exactAmount + "), now "
                    + invoice.getDaysOverdue() + " days past due.";
        } else {
            opener = "Hi " + contact + ",\n\nHope your week is going well!";
        }

        String subject = "Re: Invoice " + invoice.getInvoiceNumber() + " (" + exactAmount + ") — " + settings.getCompanyName();
        String middle;
        int confidence = 95;

        switch (blocker) {
            case "resend_w9" -> {
                subject = "W-9 & Payment Link for Invoice " + invoice.getInvoiceNumber() + " (" + exactAmount + ")";
                middle = "I've attached our current signed W-9 and Certificate of Insurance here for your AP portal:\n"
                        + "• W-9: " + settings.getW9Link() + "\n"
                        + "• COI: " + settings.getCoiLink() + "\n\n"
                        + "Once uploaded, you can settle " + invoice.getInvoiceNumber() + " (" + exactAmount
                        + ") directly via ACH/card here: " + payUrl;
                confidence = 98;
            }
            case "missing_po" -> {
                subject = "Updated Invoice " + invoice.getInvoiceNumber() + poRef + " — " + exactAmount;
                String existingPo = invoice.getPoNumber() != null && !invoice.getPoNumber().isBlank()
                        ? " We currently have PO #" + invoice.getPoNumber() + " on file."
                        : "";
                middle = "To keep this moving smoothly for your next check run, could you confirm the PO number we should reference on Invoice "
                        + invoice.getInvoiceNumber() + " (" + exactAmount + ")?" + existingPo
                        + "\n\nAs soon as you reply with the PO#, I'll send the updated PDF—and here is the direct payment link: " + payUrl;
                confidence = 95;
            }
            case "wrong_contact" -> {
                subject = "Quick routing check: Invoice " + invoice.getInvoiceNumber() + " (" + exactAmount + ")";
                middle = "Thanks for letting us know! Could you reply with the right AP contact email for "
                        + invoice.getClientName() + " so we don't clutter your inbox?\n\n"
                        + "For convenience, here is the direct settlement link for "
                        + invoice.getInvoiceNumber() + " (" + exactAmount + "): " + payUrl;
                confidence = 94;
            }
            case "payment_schedule" -> {
                subject = "Confirming pay run date — Invoice " + invoice.getInvoiceNumber() + " (" + exactAmount + ")";
                middle = "Thank you for confirming this is queued! Could you share the expected ACH/check settlement date for "
                        + invoice.getInvoiceNumber() + " (" + exactAmount + ") so I can mark it in our ledger?\n\n"
                        + "Direct payment link if easier: " + payUrl;
                confidence = 97;
            }
            default -> {
                if ("firm".equals(tone)) {
                    middle = "Please let us know if there is any blocker (PO#, W-9, or routing) holding up settlement. You can pay "
                            + exactAmount + " directly via ACH/card here: " + payUrl;
                } else if ("executive".equals(tone)) {
                    middle = "We value our partnership with " + invoice.getClientName()
                            + " and want to clear Invoice " + invoice.getInvoiceNumber() + " (" + exactAmount
                            + ") before month-end close. Please confirm the scheduled payment date today or use the direct portal: " + payUrl;
                } else {
                    middle = "Just a friendly check-in on Invoice " + invoice.getInvoiceNumber()
                            + " for " + exactAmount + " (due " + invoice.getDueDate() + ", "
                            + invoice.getDaysOverdue() + " days ago). Is anything missing on our end—like a W-9 or PO number—to clear this for your next pay run?\n\n"
                            + "You can also settle directly via ACH or card here: " + payUrl;
                }
            }
        }

        return new DraftResult(subject, opener + "\n\n" + middle + signOff, confidence);
    }

    /**
     * Computes pre-send readiness score (0-100), preSendBlocked flag, and concrete human-only task.
     */
    public void computeReadinessAndTask(InvoiceEntity inv) {
        int checksPassed = 0;
        int totalChecks = inv.isPoRequired() ? 4 : 3;

        if (inv.isPoRequired() && inv.isPoVerified()) checksPassed++;
        if (inv.isApContactVerified()) checksPassed++;
        if (inv.isTaxDocsOnFile()) checksPassed++;
        if (inv.isPortalRegistered()) checksPassed++;

        int score = (int) Math.round((checksPassed * 100.0) / totalChecks);
        inv.setReadinessScore(score);
        inv.setPreSendBlocked(score < 100);

        String blocker = inv.getBlocker() != null ? inv.getBlocker() : "general_nudge";
        if ("dispute_flagged".equals(blocker)) {
            inv.setHumanActionTask("URGENT: Review deliverable/quality dispute with delivery lead before any follow-up.");
        } else if (inv.isPoRequired() && !inv.isPoVerified()) {
            inv.setHumanActionTask("Ask your account manager to confirm the client's PO# with their project sponsor.");
        } else if (!inv.isTaxDocsOnFile() || "resend_w9".equals(blocker)) {
            inv.setHumanActionTask("Verify & attach signed W-9 / GST / TDS certificate manually (never auto-sent).");
        } else if (!inv.isApContactVerified() || "wrong_contact".equals(blocker)) {
            inv.setHumanActionTask("Confirm the verified AP billing email before enabling automated follow-ups.");
        } else if (!inv.isPortalRegistered()) {
            inv.setHumanActionTask("Confirm vendor profile is active in the client's AP portal.");
        } else if ("payment_schedule".equals(blocker)) {
            inv.setHumanActionTask("Safe-20% Auto-Eligible: Confirm ACH/NEFT settlement on scheduled pay-run date.");
        } else {
            inv.setHumanActionTask("Pre-send checks 100% green — ready for Safe-20% verified-AP follow-up.");
        }
    }

    public List<InvoiceEntity> parseCsvInvoices(String csvText, PlaybookSettingsEntity settings, long baseOrder) {
        List<InvoiceEntity> items = new ArrayList<>();
        if (csvText == null || csvText.isBlank()) return items;

        String[] lines = csvText.split("\\r?\\n");
        List<String> nonEmpty = new ArrayList<>();
        for (String line : lines) {
            if (!line.trim().isEmpty()) nonEmpty.add(line.trim());
        }
        if (nonEmpty.size() < 2) return items;

        String[] headers = nonEmpty.get(0).split(",");
        int idxInv = findCol(headers, "invoice", "inv", "number", "id");
        int idxClient = findCol(headers, "client", "company", "customer", "account");
        int idxContact = findCol(headers, "contact", "name");
        int idxEmail = findCol(headers, "email", "mail");
        int idxAmount = findCol(headers, "amount", "total", "balance", "value");
        int idxDue = findCol(headers, "due", "date");

        for (int i = 1; i < nonEmpty.size(); i++) {
            String[] cols = nonEmpty.get(i).split(",");
            if (cols.length < 3) continue;

            String invNum = getCol(cols, idxInv, "INV-" + (4100 + i));
            String client = getCol(cols, idxClient, "Client " + i);
            String contact = (idxContact >= 0 && idxContact != idxClient)
                    ? getCol(cols, idxContact, "AP Team")
                    : "AP Team";
            String email = getCol(cols, idxEmail, "ap@" + client.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "") + ".com");
            String rawAmt = getCol(cols, idxAmount, "2500").replaceAll("[^0-9.-]", "");
            double amount = 2500;
            try {
                amount = Double.parseDouble(rawAmt);
            } catch (NumberFormatException ignored) {
            }
            String dueDate = getCol(cols, idxDue, LocalDate.now().minusDays(14).toString());
            int daysOverdue = computeDaysOverdue(dueDate);

            InvoiceEntity entity = new InvoiceEntity();
            entity.setId("csv-" + System.currentTimeMillis() + "-" + i);
            entity.setInvoiceNumber(invNum);
            entity.setClientName(client);
            entity.setContactName(contact);
            entity.setContactEmail(email);
            entity.setAmount(amount);
            entity.setDueDate(dueDate);
            entity.setDaysOverdue(daysOverdue);
            entity.setStatus("pending_approval");
            entity.setBlocker("general_nudge");
            entity.setDraftTone("polite");
            entity.setCreatedOrder(baseOrder + i);

            DraftResult draft = generateReplyDraft(entity, "polite", settings);
            entity.setDraftSubject(draft.subject());
            entity.setDraftBody(draft.body());
            entity.setConfidence(draft.confidence());
            computeReadinessAndTask(entity);

            entity.getThread().add(new ThreadMessageEntity(
                    "msg-" + System.currentTimeMillis() + "-" + i,
                    "ai_system",
                    "SettleFlow Ingestion",
                    "Just now",
                    "Imported " + invNum + " (" + formatCurrency(amount) + ") — "
                            + daysOverdue + " days overdue. Drafted polite initial check-in.",
                    null
            ));

            items.add(entity);
        }
        return items;
    }

    public int computeDaysOverdue(String dueDate) {
        try {
            LocalDate due = LocalDate.parse(dueDate);
            long diff = ChronoUnit.DAYS.between(due, LocalDate.now());
            return (int) Math.max(1, diff);
        } catch (Exception e) {
            return 14;
        }
    }

    private int findCol(String[] headers, String... candidates) {
        for (int i = 0; i < headers.length; i++) {
            String h = headers[i].trim().toLowerCase(Locale.ROOT);
            for (String c : candidates) {
                if (h.contains(c)) return i;
            }
        }
        return -1;
    }

    private String getCol(String[] cols, int idx, String fallback) {
        if (idx >= 0 && idx < cols.length) {
            String val = cols[idx].trim().replaceAll("^\"|\"$", "");
            if (!val.isEmpty()) return val;
        }
        return fallback;
    }
}
