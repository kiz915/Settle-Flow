package com.settleflow.api.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailDispatchService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${settleflow.mail.enabled:false}")
    private boolean mailEnabled;

    public EmailDispatchService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public record DispatchResult(boolean sentViaSmtp, String statusNote) {}

    /**
     * Dispatches an approved AR email via SMTP when configured;
     * otherwise records a safe dry-run so local/demo usage never fails.
     */
    public DispatchResult sendFollowUp(String toEmail, String subject, String body) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (!mailEnabled || sender == null || mailUsername == null || mailUsername.isBlank()) {
            return new DispatchResult(false, "Dry-run mode (configure SMTP env vars to send live emails)");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailUsername);
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);
        sender.send(message);
        return new DispatchResult(true, "Sent live via SMTP (" + mailUsername + ")");
    }
}
