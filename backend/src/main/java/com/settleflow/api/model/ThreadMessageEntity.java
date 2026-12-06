package com.settleflow.api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "thread_messages")
public class ThreadMessageEntity {

    @Id
    private String id;

    private String sender;
    private String senderName;
    private String timestamp;

    @Column(length = 4000)
    private String body;

    private String blockerDetected;

    public ThreadMessageEntity() {
    }

    public ThreadMessageEntity(String id, String sender, String senderName, String timestamp, String body, String blockerDetected) {
        this.id = id;
        this.sender = sender;
        this.senderName = senderName;
        this.timestamp = timestamp;
        this.body = body;
        this.blockerDetected = blockerDetected;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getSender() { return sender; }
    public void setSender(String sender) { this.sender = sender; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }

    public String getBlockerDetected() { return blockerDetected; }
    public void setBlockerDetected(String blockerDetected) { this.blockerDetected = blockerDetected; }
}
