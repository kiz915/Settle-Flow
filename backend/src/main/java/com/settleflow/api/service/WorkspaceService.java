package com.settleflow.api.service;

import com.settleflow.api.model.ActivityLogEntity;
import com.settleflow.api.model.InvoiceEntity;
import com.settleflow.api.model.PlaybookSettingsEntity;
import com.settleflow.api.model.ThreadMessageEntity;
import com.settleflow.api.repository.ActivityLogRepository;
import com.settleflow.api.repository.InvoiceRepository;
import com.settleflow.api.repository.PlaybookSettingsRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class WorkspaceService {

    private final InvoiceRepository invoiceRepository;
    private final PlaybookSettingsRepository settingsRepository;
    private final ActivityLogRepository activityRepository;
    private final ArDraftService draftService;
    private final EmailDispatchService emailDispatchService;
    private final WorkspaceStreamService streamService;

    public WorkspaceService(
            InvoiceRepository invoiceRepository,
            PlaybookSettingsRepository settingsRepository,
            ActivityLogRepository activityRepository,
            ArDraftService draftService,
            EmailDispatchService emailDispatchService,
            WorkspaceStreamService streamService
    ) {
        this.invoiceRepository = invoiceRepository;
        this.settingsRepository = settingsRepository;
        this.activityRepository = activityRepository;
        this.draftService = draftService;
        this.emailDispatchService = emailDispatchService;
        this.streamService = streamService;
    }

    @PostConstruct
    public void ensureSeeded() {
        if (settingsRepository.count() == 0) {
            settingsRepository.save(createDefaultSettings());
        }
        if (invoiceRepository.count() == 0) {
            seedDemoData();
        } else {
            List<InvoiceEntity> existing = invoiceRepository.findAll();
            boolean changed = false;
            for (InvoiceEntity inv : existing) {
                if (inv.getHumanActionTask() == null) {
                    inv.setPoRequired(true);
                    inv.setPoVerified(inv.getPoNumber() != null && !inv.getPoNumber().isBlank());
                    inv.setApContactVerified(!"wrong_contact".equals(inv.getBlocker()));
                    inv.setTaxDocsOnFile(!"resend_w9".equals(inv.getBlocker()));
                    inv.setPortalRegistered(!"resend_w9".equals(inv.getBlocker()));
                    draftService.computeReadinessAndTask(inv);
                    changed = true;
                }
            }
            if (changed) {
                invoiceRepository.saveAll(existing);
            }
        }
    }

    public Map<String, Object> getWorkspaceSnapshot() {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        List<InvoiceEntity> invoices = invoiceRepository.findAllByOrderByCreatedOrderDesc();
        List<ActivityLogEntity> activities = activityRepository.findTop15ByOrderByCreatedAtDesc();
        return Map.of(
                "settings", settings,
                "invoices", invoices,
                "activities", activities
        );
    }

    @Transactional
    public InvoiceEntity approveAndSend(String id, String subject, String body) {
        InvoiceEntity inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Invoice not found: " + id));
        PlaybookSettingsEntity settings = getOrCreateSettings();

        inv.setStatus("sent");
        if (subject != null && !subject.isBlank()) inv.setDraftSubject(subject);
        if (body != null && !body.isBlank()) inv.setDraftBody(body);

        EmailDispatchService.DispatchResult dispatch = emailDispatchService.sendFollowUp(
                inv.getContactEmail(),
                inv.getDraftSubject(),
                inv.getDraftBody()
        );

        inv.getThread().add(new ThreadMessageEntity(
                "msg-" + System.currentTimeMillis(),
                "vendor",
                settings.getSenderName() + " (" + (dispatch.sentViaSmtp() ? "Sent via SMTP" : "Approved Dry-Run") + ")",
                "Just now",
                "Subject: " + inv.getDraftSubject() + "\n\n" + inv.getDraftBody(),
                null
        ));

        InvoiceEntity saved = invoiceRepository.save(inv);
        logActivity("approved", "Approved follow-up for " + inv.getInvoiceNumber(),
                inv.getClientName() + " (" + draftService.formatCurrency(inv.getAmount()) + ") • " + dispatch.statusNote(), inv.getAmount());
        return saved;
    }

    @Transactional
    public InvoiceEntity markPaid(String id) {
        InvoiceEntity inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Invoice not found: " + id));

        inv.setStatus("paid");
        inv.setDaysOverdue(0);
        inv.setPaidAt("Just now");
        inv.getThread().add(new ThreadMessageEntity(
                "msg-" + System.currentTimeMillis(),
                "ai_system",
                "Payment Confirmed",
                "Just now",
                "Payment settled: " + draftService.formatCurrency(inv.getAmount()) + " recorded.",
                null
        ));

        InvoiceEntity saved = invoiceRepository.save(inv);
        logActivity("paid", inv.getInvoiceNumber() + " marked Paid",
                "Collected " + draftService.formatCurrency(inv.getAmount()) + " from " + inv.getClientName(), inv.getAmount());
        return saved;
    }

    @Transactional
    public InvoiceEntity regenerateDraft(String id, String tone) {
        InvoiceEntity inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Invoice not found: " + id));
        PlaybookSettingsEntity settings = getOrCreateSettings();
        String chosenTone = (tone != null && !tone.isBlank()) ? tone : "polite";

        ArDraftService.DraftResult draft = draftService.generateReplyDraft(inv, chosenTone, settings);
        inv.setDraftTone(chosenTone);
        inv.setDraftSubject(draft.subject());
        inv.setDraftBody(draft.body());
        inv.setConfidence(draft.confidence());
        return invoiceRepository.save(inv);
    }

    @Transactional
    public InvoiceEntity simulateReply(String id, String replyText) {
        InvoiceEntity inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Invoice not found: " + id));
        PlaybookSettingsEntity settings = getOrCreateSettings();

        String blocker = draftService.classifyBlocker(replyText);
        inv.setBlocker(blocker);
        inv.setStatus("dispute_flagged".equals(blocker) ? "escalated" : "pending_approval");

        ArDraftService.DraftResult draft = draftService.generateReplyDraft(inv, inv.getDraftTone(), settings);
        inv.setDraftSubject(draft.subject());
        inv.setDraftBody(draft.body());
        inv.setConfidence(draft.confidence());

        if ("resend_w9".equals(blocker)) inv.setTaxDocsOnFile(false);
        if ("missing_po".equals(blocker)) {
            inv.setPoRequired(true);
            inv.setPoVerified(false);
        }
        if ("wrong_contact".equals(blocker)) inv.setApContactVerified(false);
        draftService.computeReadinessAndTask(inv);

        inv.getThread().add(new ThreadMessageEntity(
                "msg-" + System.currentTimeMillis(),
                "client_ap",
                inv.getContactName() + " (Simulated AP)",
                "Just now",
                replyText,
                blocker
        ));

        InvoiceEntity saved = invoiceRepository.save(inv);
        logActivity(
                "dispute_flagged".equals(blocker) ? "dispute_flagged" : "reply_received",
                "dispute_flagged".equals(blocker)
                        ? "Dispute flagged on " + inv.getInvoiceNumber()
                        : "AP reply classified on " + inv.getInvoiceNumber(),
                replyText,
                inv.getAmount()
        );
        return saved;
    }

    @Transactional
    public List<InvoiceEntity> importCsv(String csvText) {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        List<InvoiceEntity> parsed = draftService.parseCsvInvoices(csvText, settings, System.currentTimeMillis());
        if (!parsed.isEmpty()) {
            invoiceRepository.saveAll(parsed);
            logActivity("imported", "Imported " + parsed.size() + " overdue invoice(s)",
                    "Generated verified AI drafts ready for 1-click approval.", null);
        }
        return parsed;
    }

    @Transactional
    public InvoiceEntity addManualInvoice(
            String invoiceNumber,
            String clientName,
            String contactName,
            String contactEmail,
            double amount,
            String dueDate
    ) {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        int daysOverdue = draftService.computeDaysOverdue(dueDate);

        InvoiceEntity entity = new InvoiceEntity();
        entity.setId("manual-" + System.currentTimeMillis());
        entity.setInvoiceNumber(invoiceNumber);
        entity.setClientName(clientName);
        entity.setContactName(contactName);
        entity.setContactEmail(contactEmail);
        entity.setAmount(amount);
        entity.setDueDate(dueDate);
        entity.setDaysOverdue(daysOverdue);
        entity.setStatus("pending_approval");
        entity.setBlocker("general_nudge");
        entity.setDraftTone("polite");
        entity.setCreatedOrder(System.currentTimeMillis());

        ArDraftService.DraftResult draft = draftService.generateReplyDraft(entity, "polite", settings);
        entity.setDraftSubject(draft.subject());
        entity.setDraftBody(draft.body());
        entity.setConfidence(draft.confidence());
        draftService.computeReadinessAndTask(entity);

        entity.getThread().add(new ThreadMessageEntity(
                "msg-" + System.currentTimeMillis(),
                "ai_system",
                "SettleFlow Ingestion",
                "Just now",
                "Added " + invoiceNumber + " (" + draftService.formatCurrency(amount) + "). Drafted polite initial check-in.",
                null
        ));

        InvoiceEntity saved = invoiceRepository.save(entity);
        logActivity("imported", "Added " + invoiceNumber,
                clientName + " (" + draftService.formatCurrency(amount) + ")", amount);
        return saved;
    }

    @Transactional
    public PlaybookSettingsEntity updateSettings(PlaybookSettingsEntity next) {
        next.setId(1L);
        PlaybookSettingsEntity saved = settingsRepository.save(next);
        List<InvoiceEntity> all = invoiceRepository.findAll();
        for (InvoiceEntity inv : all) {
            if (!"paid".equals(inv.getStatus())) {
                ArDraftService.DraftResult draft = draftService.generateReplyDraft(inv, inv.getDraftTone(), saved);
                inv.setDraftSubject(draft.subject());
                inv.setDraftBody(draft.body());
            }
        }
        invoiceRepository.saveAll(all);
        return saved;
    }

    @Scheduled(fixedDelay = 3600000, initialDelay = 60000)
    public void scheduledAutopilotSweep() {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        if (!settings.isRequireOneClickApproval()) {
            runAutopilot();
        }
    }

    @Transactional
    public InvoiceEntity updateChecklist(
            String id,
            boolean poRequired,
            boolean poVerified,
            boolean apContactVerified,
            boolean taxDocsOnFile,
            boolean portalRegistered
    ) {
        InvoiceEntity inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Invoice not found: " + id));
        inv.setPoRequired(poRequired);
        inv.setPoVerified(poVerified);
        inv.setApContactVerified(apContactVerified);
        inv.setTaxDocsOnFile(taxDocsOnFile);
        inv.setPortalRegistered(portalRegistered);
        draftService.computeReadinessAndTask(inv);
        InvoiceEntity saved = invoiceRepository.save(inv);
        logActivity("checklist", "Updated pre-send checklist for " + inv.getInvoiceNumber(),
                "Readiness score: " + saved.getReadinessScore() + "%", null);
        return saved;
    }

    public Map<String, Object> getVendorProfile() {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        return Map.of(
                "companyName", settings.getCompanyName(),
                "senderName", settings.getSenderName(),
                "senderTitle", settings.getSenderTitle(),
                "w9Link", settings.getW9Link(),
                "coiLink", settings.getCoiLink(),
                "paymentLinkBase", settings.getPaymentLinkBase(),
                "verifiedTaxDocs", true,
                "poPolicy", "PO number required on invoices > $2,500",
                "payRunWindow", "Fridays 2:00 PM IST / EST"
        );
    }

    @Transactional
    public int runAutopilot() {
        List<InvoiceEntity> all = invoiceRepository.findAll();
        int sentCount = 0;

        for (InvoiceEntity inv : all) {
            String blocker = inv.getBlocker() != null ? inv.getBlocker() : "general_nudge";
            boolean isSafe20 = "payment_schedule".equals(blocker)
                    || ("general_nudge".equals(blocker) && inv.isApContactVerified() && !inv.isPreSendBlocked());

            if ("pending_approval".equals(inv.getStatus())
                    && isSafe20
                    && inv.getConfidence() >= 94) {
                EmailDispatchService.DispatchResult dispatch = emailDispatchService.sendFollowUp(
                        inv.getContactEmail(),
                        inv.getDraftSubject(),
                        inv.getDraftBody()
                );
                inv.setStatus("sent");
                inv.getThread().add(new ThreadMessageEntity(
                        "msg-" + System.nanoTime(),
                        "vendor",
                        "SettleFlow Safe-20% Auto-Pilot (" + (dispatch.sentViaSmtp() ? "Sent via SMTP" : "Dry-Run") + ")",
                        "Just now",
                        "Subject: " + inv.getDraftSubject() + "\n\n" + inv.getDraftBody(),
                        null
                ));
                sentCount++;
            }
        }

        if (sentCount > 0) {
            invoiceRepository.saveAll(all);
            logActivity("approved", "Safe-20% Auto-Pilot dispatched " + sentCount + " verified follow-up(s)",
                    "Never auto-sends tax docs, PO requests, or disputes.", null);
        }
        return sentCount;
    }

    @Transactional
    public Map<String, Object> resetDemo() {
        invoiceRepository.deleteAll();
        activityRepository.deleteAll();
        settingsRepository.deleteAll();
        settingsRepository.save(createDefaultSettings());
        seedDemoData();
        return getWorkspaceSnapshot();
    }

    private PlaybookSettingsEntity getOrCreateSettings() {
        return settingsRepository.findById(1L).orElseGet(() -> settingsRepository.save(createDefaultSettings()));
    }

    private void logActivity(String type, String title, String detail, Double amount) {
        activityRepository.save(new ActivityLogEntity(
                "act-" + System.nanoTime(),
                "Just now",
                type,
                title,
                detail,
                amount,
                System.currentTimeMillis()
        ));
        streamService.broadcastUpdate(type);
    }

    private PlaybookSettingsEntity createDefaultSettings() {
        PlaybookSettingsEntity s = new PlaybookSettingsEntity();
        s.setId(1L);
        s.setCompanyName("Apex Digital Studio");
        s.setSenderName("Alex Rivera");
        s.setSenderTitle("Finance & Operations");
        s.setPaymentLinkBase("https://pay.apexstudio.io/inv");
        s.setW9Link("https://docs.apexstudio.io/w9-2026.pdf");
        s.setCoiLink("https://docs.apexstudio.io/coi-2026.pdf");
        s.setAutoFlagDisputes(true);
        s.setRequireOneClickApproval(true);
        return s;
    }

    private void seedDemoData() {
        PlaybookSettingsEntity settings = getOrCreateSettings();
        long now = System.currentTimeMillis();

        InvoiceEntity inv1 = buildSeed("inv-1", "INV-4082", "Meridian Freight Systems", "Claire Bennett",
                "ap@meridianfreight.com", 8450, "2026-11-14", 21, "pending_approval", "resend_w9", null, "polite", now + 6, settings);
        inv1.getThread().add(new ThreadMessageEntity("t-1", "vendor", "Alex Rivera", "3 days ago",
                "Hi Claire, checking in on INV-4082 ($8,450) which came due Nov 14. Let us know if you need anything to clear it.", null));
        inv1.getThread().add(new ThreadMessageEntity("t-2", "client_ap", "Claire Bennett (AP)", "2 hours ago",
                "Hi Alex — our AP portal locked your vendor profile because your 2026 W-9 and COI aren't attached. Can you resend those?", "resend_w9"));

        InvoiceEntity inv2 = buildSeed("inv-2", "INV-4076", "Kestrel Cloud MSP", "David Chen",
                "dchen@kestrelmsp.io", 14200, "2026-11-06", 29, "pending_approval", "missing_po", "PO-8841", "firm", now + 5, settings);
        inv2.getThread().add(new ThreadMessageEntity("t-3", "vendor", "Alex Rivera", "5 days ago",
                "Hi David, following up on INV-4076 ($14,200) due Nov 6.", null));
        inv2.getThread().add(new ThreadMessageEntity("t-4", "client_ap", "David Chen (Controller)", "Yesterday",
                "Our ERP rejected INV-4076 because it doesn't list a purchase order number. Please confirm PO #8841 on the thread.", "missing_po"));

        InvoiceEntity inv3 = buildSeed("inv-3", "INV-4089", "Strata Recruiting Group", "Priya Nair",
                "priya@stratarecruiting.com", 5900, "2026-11-20", 15, "pending_approval", "payment_schedule", null, "polite", now + 4, settings);
        inv3.getThread().add(new ThreadMessageEntity("t-5", "client_ap", "Priya Nair", "4 hours ago",
                "Got this! We're batching our ACH run this Friday—should hit your account early next week.", "payment_schedule"));

        InvoiceEntity inv4 = buildSeed("inv-4", "INV-4064", "Boreal Manufacturing", "Tomoko Sato",
                "tsato@borealmfg.com", 19500, "2026-10-28", 38, "escalated", "dispute_flagged", null, "polite", now + 3, settings);
        inv4.getThread().add(new ThreadMessageEntity("t-6", "client_ap", "Tomoko Sato", "1 day ago",
                "Holding payment—our ops VP mentioned the Q4 analytics deliverable was incomplete. Need to resolve that before releasing $19,500.", "dispute_flagged"));

        InvoiceEntity inv5 = buildSeed("inv-5", "INV-4051", "Halcyon Biotech Ops", "Jordan Miller",
                "ap@halcyonops.com", 11800, "2026-10-30", 0, "paid", "general_nudge", null, "polite", now + 2, settings);
        inv5.setPaidAt("2 days ago");
        inv5.getThread().add(new ThreadMessageEntity("t-7", "ai_system", "Stripe / ACH Webhook", "2 days ago",
                "Payment settled: $11,800 received via ACH.", null));

        InvoiceEntity inv6 = buildSeed("inv-6", "INV-4058", "Redwood Commercial", "Hannah Brooks",
                "hbrooks@redwoodcre.com", 7600, "2026-11-02", 0, "paid", "missing_po", null, "polite", now + 1, settings);
        inv6.setPaidAt("5 days ago");
        inv6.getThread().add(new ThreadMessageEntity("t-8", "ai_system", "Stripe / ACH Webhook", "5 days ago",
                "Payment settled: $7,600 received via ACH after PO# confirmation.", null));

        invoiceRepository.saveAll(List.of(inv1, inv2, inv3, inv4, inv5, inv6));

        activityRepository.saveAll(List.of(
                new ActivityLogEntity("act-1", "2 hours ago", "reply_received",
                        "W-9 blocker detected on INV-4082",
                        "Meridian Freight AP requested 2026 W-9 & COI. Reply drafted (98% confidence).", 8450.0, now + 4),
                new ActivityLogEntity("act-2", "4 hours ago", "reply_received",
                        "Pay run scheduled on INV-4089",
                        "Strata Recruiting confirmed Friday ACH batch.", 5900.0, now + 3),
                new ActivityLogEntity("act-3", "1 day ago", "dispute_flagged",
                        "Quality dispute flagged — automation paused",
                        "Boreal Manufacturing (INV-4064) requires founder review.", 19500.0, now + 2),
                new ActivityLogEntity("act-4", "2 days ago", "paid",
                        "INV-4051 settled via ACH",
                        "Halcyon Biotech Ops paid in full 3 days after W-9 resend.", 11800.0, now + 1)
        ));
    }

    private InvoiceEntity buildSeed(
            String id, String invNum, String client, String contact, String email,
            double amount, String due, int daysOverdue, String status, String blocker,
            String po, String tone, long order, PlaybookSettingsEntity settings
    ) {
        InvoiceEntity inv = new InvoiceEntity();
        inv.setId(id);
        inv.setInvoiceNumber(invNum);
        inv.setClientName(client);
        inv.setContactName(contact);
        inv.setContactEmail(email);
        inv.setAmount(amount);
        inv.setDueDate(due);
        inv.setDaysOverdue(daysOverdue);
        inv.setStatus(status);
        inv.setBlocker(blocker);
        inv.setPoNumber(po);
        inv.setDraftTone(tone);
        inv.setCreatedOrder(order);

        ArDraftService.DraftResult draft = draftService.generateReplyDraft(inv, tone, settings);
        inv.setDraftSubject(draft.subject());
        inv.setDraftBody(draft.body());
        inv.setConfidence(draft.confidence());
        inv.setPoRequired(true);
        inv.setPoVerified(po != null && !po.isBlank());
        inv.setApContactVerified(!"wrong_contact".equals(blocker));
        inv.setTaxDocsOnFile(!"resend_w9".equals(blocker));
        inv.setPortalRegistered(!"resend_w9".equals(blocker));
        draftService.computeReadinessAndTask(inv);
        return inv;
    }
}
