package com.settleflow.api.controller;

import com.settleflow.api.model.InvoiceEntity;
import com.settleflow.api.model.PlaybookSettingsEntity;
import com.settleflow.api.service.WorkspaceService;
import com.settleflow.api.service.WorkspaceStreamService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/v1")
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final WorkspaceStreamService streamService;

    public WorkspaceController(WorkspaceService workspaceService, WorkspaceStreamService streamService) {
        this.workspaceService = workspaceService;
        this.streamService = streamService;
    }

    public record ApproveRequest(String subject, String body) {}
    public record RegenerateRequest(String tone) {}
    public record SimulateReplyRequest(String replyText) {}
    public record CsvImportRequest(String csvText) {}
    public record ManualInvoiceRequest(
            String invoiceNumber,
            String clientName,
            String contactName,
            String contactEmail,
            double amount,
            String dueDate
    ) {}
    public record ChecklistUpdateRequest(
            boolean poRequired,
            boolean poVerified,
            boolean apContactVerified,
            boolean taxDocsOnFile,
            boolean portalRegistered
    ) {}

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok", "service", "settleflow-api");
    }

    @GetMapping(value = "/workspace/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamWorkspace() {
        return streamService.subscribe();
    }

    @GetMapping("/workspace")
    public Map<String, Object> getWorkspace() {
        return workspaceService.getWorkspaceSnapshot();
    }

    @PostMapping("/invoices")
    public ResponseEntity<InvoiceEntity> addInvoice(@RequestBody ManualInvoiceRequest req) {
        if (req.clientName() == null || req.clientName().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        InvoiceEntity created = workspaceService.addManualInvoice(
                req.invoiceNumber(),
                req.clientName(),
                req.contactName(),
                req.contactEmail(),
                req.amount(),
                req.dueDate()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/invoices/import-csv")
    public Map<String, Object> importCsv(@RequestBody CsvImportRequest req) {
        List<InvoiceEntity> imported = workspaceService.importCsv(req.csvText());
        return Map.of("importedCount", imported.size(), "invoices", imported);
    }

    @PostMapping("/invoices/{id}/approve")
    public InvoiceEntity approve(@PathVariable String id, @RequestBody ApproveRequest req) {
        return workspaceService.approveAndSend(id, req.subject(), req.body());
    }

    @PostMapping("/invoices/{id}/mark-paid")
    public InvoiceEntity markPaid(@PathVariable String id) {
        return workspaceService.markPaid(id);
    }

    @PostMapping("/invoices/{id}/regenerate")
    public InvoiceEntity regenerate(@PathVariable String id, @RequestBody RegenerateRequest req) {
        return workspaceService.regenerateDraft(id, req.tone());
    }

    @PostMapping("/invoices/{id}/simulate-reply")
    public InvoiceEntity simulateReply(@PathVariable String id, @RequestBody SimulateReplyRequest req) {
        return workspaceService.simulateReply(id, req.replyText());
    }

    @PostMapping("/invoices/{id}/checklist")
    public InvoiceEntity updateChecklist(@PathVariable String id, @RequestBody ChecklistUpdateRequest req) {
        return workspaceService.updateChecklist(
                id,
                req.poRequired(),
                req.poVerified(),
                req.apContactVerified(),
                req.taxDocsOnFile(),
                req.portalRegistered()
        );
    }

    @GetMapping("/vendor-profile")
    public Map<String, Object> getVendorProfile() {
        return workspaceService.getVendorProfile();
    }

    @PutMapping("/settings")
    public PlaybookSettingsEntity updateSettings(@RequestBody PlaybookSettingsEntity settings) {
        return workspaceService.updateSettings(settings);
    }

    @PostMapping("/workspace/autopilot")
    public Map<String, Object> runAutopilot() {
        int dispatched = workspaceService.runAutopilot();
        return Map.of("dispatchedCount", dispatched);
    }

    @PostMapping("/workspace/reset")
    public Map<String, Object> resetWorkspace() {
        return workspaceService.resetDemo();
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(NoSuchElementException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
    }
}
