
package com.payment.gateway.controller;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.annotation.*;

import com.payment.gateway.entity.Customer;
import com.payment.gateway.entity.EmailOtp;
import com.payment.gateway.repository.CustomerRepository;
import com.payment.gateway.repository.EmailOtpRepository;
import com.payment.gateway.service.EmailSenderService;

@RestController
@RequestMapping("/events-api/api/email-otp")
public class EmailOtpController {

    private static final Logger logger =
            LoggerFactory.getLogger(EmailOtpController.class);

    private static final int OTP_EXPIRY_MINUTES = 5;

    private final CustomerRepository customerRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final EmailSenderService emailSenderService;

    private final SecureRandom secureRandom = new SecureRandom();

    public EmailOtpController(
            CustomerRepository customerRepository,
            EmailOtpRepository emailOtpRepository,
            EmailSenderService emailSenderService) {

        this.customerRepository = customerRepository;
        this.emailOtpRepository = emailOtpRepository;
        this.emailSenderService = emailSenderService;
    }

    @PostMapping("/send/{customerId}")
    public ResponseEntity<?> sendOtp(
            @PathVariable Long customerId) {

        Customer customer = customerRepository
                .findById(customerId)
                .orElse(null);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "message", "Customer not found"
                    ));
        }

        String recipientEmail = customer.getEmail();

        if (recipientEmail == null || recipientEmail.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "Customer email address is missing"
                    ));
        }

        String otp = String.format(
                "%06d",
                secureRandom.nextInt(1_000_000)
        );

        EmailOtp emailOtp = new EmailOtp();
        emailOtp.setCustomerId(customerId);
        emailOtp.setOtp(otp);
        emailOtp.setExpiryTime(
                LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES)
        );
        emailOtp.setVerified(false);

        try {
            // Send the email first.
            emailSenderService.sendOtp(recipientEmail, otp);

            // Save the OTP only after the mail service accepts the send.
            emailOtpRepository.save(emailOtp);

            logger.info(
                    "Email OTP send operation completed for customer ID {}",
                    customerId
            );

            return ResponseEntity.ok(Map.of(
                    "message", "OTP sent successfully to your email",
                    "customerId", customerId,
                    "email", recipientEmail,
                    "expiresInMinutes", OTP_EXPIRY_MINUTES
            ));

        } catch (MailException ex) {
            logger.error(
                    "Failed to send email OTP for customer ID {}. Error: {}",
                    customerId,
                    ex.getMessage(),
                    ex
            );

            return ResponseEntity.status(
                    HttpStatus.SERVICE_UNAVAILABLE
            ).body(Map.of(
                    "message",
                    "Email could not be sent. Check the STS Console and Gmail SMTP settings."
            ));
        }
    }

    @PostMapping("/verify/{customerId}")
    public ResponseEntity<?> verifyOtp(
            @PathVariable Long customerId,
            @RequestBody Map<String, String> request) {

        String enteredOtp = request.get("otp");

        if (enteredOtp == null || enteredOtp.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "OTP is required"
                    ));
        }

        EmailOtp emailOtp = emailOtpRepository
                .findTopByCustomerIdOrderByIdDesc(customerId)
                .orElse(null);

        if (emailOtp == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "Request an OTP first"
                    ));
        }

        if (emailOtp.isVerified()) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "OTP has already been used"
                    ));
        }

        if (emailOtp.getExpiryTime() == null
                || !LocalDateTime.now().isBefore(
                        emailOtp.getExpiryTime())) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "OTP has expired"
                    ));
        }

        if (!emailOtp.getOtp().equals(enteredOtp.trim())) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message", "Invalid OTP"
                    ));
        }

        emailOtp.setVerified(true);
        emailOtpRepository.save(emailOtp);

        return ResponseEntity.ok(Map.of(
                "message", "Email OTP verified successfully",
                "customerId", customerId,
                "emailVerified", true
        ));
    }
}