package com.settleflow.api.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "invoices")
public class InvoiceEntity {

    @Id
    private String id;

    private String invoiceNumber;
    private String clientName;
    private String contactName;
    private String contactEmail;
    private double amount;
    private String dueDate;
    private int daysOverdue;
    private String status;
    private String blocker;
    private String poNumber;

    @Column(length = 500)
    private String draftSubject;

    @Column(length = 5000)
    private String draftBody;

    private String draftTone;
    private int confidence;
    private String paidAt;
    private long createdOrder;

    // Pre-send readiness checklist (Prevent before sending)
    private Boolean poRequired = true;
    private Boolean poVerified = false;
    private Boolean apContactVerified = true;
    private Boolean taxDocsOnFile = true;
    private Boolean portalRegistered = true;
    private Integer readinessScore = 80;
    private Boolean preSendBlocked = false;

    @Column(length = 1000)
    private String humanActionTask;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "invoice_id")
    @OrderColumn(name = "msg_order")
    private List<ThreadMessageEntity> thread = new ArrayList<>();

    public InvoiceEntity() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }

    public String getClientName() { return clientName; }
    public void setClientName(String clientName) { this.clientName = clientName; }

    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }

    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }

    public int getDaysOverdue() { return daysOverdue; }
    public void setDaysOverdue(int daysOverdue) { this.daysOverdue = daysOverdue; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getBlocker() { return blocker; }
    public void setBlocker(String blocker) { this.blocker = blocker; }

    public String getPoNumber() { return poNumber; }
    public void setPoNumber(String poNumber) { this.poNumber = poNumber; }

    public String getDraftSubject() { return draftSubject; }
    public void setDraftSubject(String draftSubject) { this.draftSubject = draftSubject; }

    public String getDraftBody() { return draftBody; }
    public void setDraftBody(String draftBody) { this.draftBody = draftBody; }

    public String getDraftTone() { return draftTone; }
    public void setDraftTone(String draftTone) { this.draftTone = draftTone; }

    public int getConfidence() { return confidence; }
    public void setConfidence(int confidence) { this.confidence = confidence; }

    public String getPaidAt() { return paidAt; }
    public void setPaidAt(String paidAt) { this.paidAt = paidAt; }

    public long getCreatedOrder() { return createdOrder; }
    public void setCreatedOrder(long createdOrder) { this.createdOrder = createdOrder; }

    public List<ThreadMessageEntity> getThread() { return thread; }
    public void setThread(List<ThreadMessageEntity> thread) { this.thread = thread; }

    public boolean isPoRequired() { return poRequired != null ? poRequired : true; }
    public void setPoRequired(Boolean poRequired) { this.poRequired = poRequired; }

    public boolean isPoVerified() { return poVerified != null ? poVerified : false; }
    public void setPoVerified(Boolean poVerified) { this.poVerified = poVerified; }

    public boolean isApContactVerified() { return apContactVerified != null ? apContactVerified : true; }
    public void setApContactVerified(Boolean apContactVerified) { this.apContactVerified = apContactVerified; }

    public boolean isTaxDocsOnFile() { return taxDocsOnFile != null ? taxDocsOnFile : true; }
    public void setTaxDocsOnFile(Boolean taxDocsOnFile) { this.taxDocsOnFile = taxDocsOnFile; }

    public boolean isPortalRegistered() { return portalRegistered != null ? portalRegistered : true; }
    public void setPortalRegistered(Boolean portalRegistered) { this.portalRegistered = portalRegistered; }

    public int getReadinessScore() { return readinessScore != null ? readinessScore : 80; }
    public void setReadinessScore(Integer readinessScore) { this.readinessScore = readinessScore; }

    public boolean isPreSendBlocked() { return preSendBlocked != null ? preSendBlocked : false; }
    public void setPreSendBlocked(Boolean preSendBlocked) { this.preSendBlocked = preSendBlocked; }

    public String getHumanActionTask() { return humanActionTask; }
    public void setHumanActionTask(String humanActionTask) { this.humanActionTask = humanActionTask; }
}
