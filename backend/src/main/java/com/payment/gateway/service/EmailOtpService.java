
package com.payment.gateway.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailOtpService {

    private final JavaMailSender mailSender;
    private final SecureRandom random = new SecureRandom();

    private final Map<Long, OtpRecord> otpStore =
            new ConcurrentHashMap<>();

    public EmailOtpService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtp(Long customerId, String email) {
        String otp = String.format("%06d", random.nextInt(1_000_000));

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Tendy & Trendy Tickets Email Verification OTP");
        message.setText(
            "Hello,\n\n" +
            "Your Tendy & Trendy Tickets verification OTP is: " + otp + "\n\n" +
            "This OTP expires in 5 minutes.\n" +
            "Do not share this code with anyone."
        );

        // Send the email before storing the OTP as successfully sent.
        mailSender.send(message);

        otpStore.put(
            customerId,
            new OtpRecord(
                otp,
                LocalDateTime.now().plusMinutes(5)
            )
        );
    }

    public boolean verifyOtp(Long customerId, String enteredOtp) {
        OtpRecord record = otpStore.get(customerId);

        if (record == null || enteredOtp == null) {
            return false;
        }

        if (LocalDateTime.now().isAfter(record.expiry)) {
            otpStore.remove(customerId);
            return false;
        }

        if (!record.otp.equals(enteredOtp.trim())) {
            return false;
        }

        otpStore.remove(customerId);
        return true;
    }

    private static class OtpRecord {
        private final String otp;
        private final LocalDateTime expiry;

        private OtpRecord(String otp, LocalDateTime expiry) {
            this.otp = otp;
            this.expiry = expiry;
        }
    }
}
