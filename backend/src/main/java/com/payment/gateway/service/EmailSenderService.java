package com.payment.gateway.service;

import com.payment.gateway.entity.PaymentReceipt;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailSenderService {

    private static final Logger logger = LoggerFactory.getLogger(EmailSenderService.class);

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@payflow.local}")
    private String senderEmail;

    public EmailSenderService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    // Send email verification OTP
    public void sendOtp(String recipientEmail, String otp) {
        if (senderEmail == null || senderEmail.isBlank() || recipientEmail == null || recipientEmail.isBlank()) {
            logger.warn("Skipping email OTP send because mail username or recipient is not configured.");
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(recipientEmail);
            message.setSubject("Tendy & Trendy Tickets - Email Verification OTP");
            message.setText(
                    "Hello,\n\n"
                    + "Your Tendy & Trendy Tickets verification OTP is: " + otp + "\n\n"
                    + "This OTP expires in 5 minutes.\n"
                    + "Do not share this code with anyone.\n\n"
                    + "Regards,\nTendy & Trendy Tickets Team"
            );

            mailSender.send(message);
        } catch (Exception ex) {
            logger.error("Failed to send OTP email to {}: {}", recipientEmail, ex.getMessage());
        }
    }

    // Send payment receipt by email
    public void sendReceipt(PaymentReceipt receipt) {
        if (receipt == null || receipt.getCustomerEmail() == null || receipt.getCustomerEmail().isBlank()) {
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(receipt.getCustomerEmail());
            message.setSubject("Tendy & Trendy Tickets - Payment Receipt " + receipt.getReceiptNumber());
            message.setText(
                    "Hello " + receipt.getCustomerName() + ",\n\n"
                    + "Your payment was completed successfully.\n\n"
                    + "========== PAYMENT RECEIPT ==========\n"
                    + "Receipt Number: " + receipt.getReceiptNumber() + "\n"
                    + "Payment ID: " + receipt.getPaymentId() + "\n"
                    + "Amount: INR " + receipt.getAmount() + "\n"
                    + "Payment Method: " + receipt.getPaymentMethod() + "\n"
                    + "Transaction Reference: " + receipt.getTransactionReference() + "\n"
                    + "Date: " + receipt.getGeneratedAt() + "\n"
                    + "=====================================\n\n"
                    + "Thank you,\nTendy & Trendy Tickets Team"
            );

            mailSender.send(message);
        } catch (Exception ex) {
            logger.error("Failed to send receipt email to {}: {}", receipt.getCustomerEmail(), ex.getMessage());
        }
    }
}
