package com.settleflow.api.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "playbook_settings")
public class PlaybookSettingsEntity {

    @Id
    private Long id = 1L;

    private String companyName;
    private String senderName;
    private String senderTitle;
    private String paymentLinkBase;
    private String w9Link;
    private String coiLink;
    private boolean autoFlagDisputes;
    private boolean requireOneClickApproval;

    public PlaybookSettingsEntity() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getSenderTitle() { return senderTitle; }
    public void setSenderTitle(String senderTitle) { this.senderTitle = senderTitle; }

    public String getPaymentLinkBase() { return paymentLinkBase; }
    public void setPaymentLinkBase(String paymentLinkBase) { this.paymentLinkBase = paymentLinkBase; }

    public String getW9Link() { return w9Link; }
    public void setW9Link(String w9Link) { this.w9Link = w9Link; }

    public String getCoiLink() { return coiLink; }
    public void setCoiLink(String coiLink) { this.coiLink = coiLink; }

    public boolean isAutoFlagDisputes() { return autoFlagDisputes; }
    public void setAutoFlagDisputes(boolean autoFlagDisputes) { this.autoFlagDisputes = autoFlagDisputes; }

    public boolean isRequireOneClickApproval() { return requireOneClickApproval; }
    public void setRequireOneClickApproval(boolean requireOneClickApproval) { this.requireOneClickApproval = requireOneClickApproval; }
}
