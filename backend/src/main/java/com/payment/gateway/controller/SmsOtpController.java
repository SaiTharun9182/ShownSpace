
package com.payment.gateway.controller;

import com.payment.gateway.entity.SmsOtp;
import com.payment.gateway.repository.SmsOtpRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/events-api/api/sms-otp")
public class SmsOtpController {

    private static final String FIXED_TEST_OTP = "123456";
    private static final int OTP_EXPIRY_MINUTES = 5;

    private final SmsOtpRepository smsOtpRepository;

    public SmsOtpController(SmsOtpRepository smsOtpRepository) {
        this.smsOtpRepository = smsOtpRepository;
    }

    // Generate and save a fixed demo OTP
    @PostMapping("/send/{customerId}")
    public ResponseEntity<?> sendOtp(
            @PathVariable Long customerId) {

        SmsOtp smsOtp = new SmsOtp();
        smsOtp.setCustomerId(customerId);
        smsOtp.setOtp(FIXED_TEST_OTP);
        smsOtp.setExpiryTime(
                LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES)
        );
        smsOtp.setVerified(false);

        smsOtpRepository.save(smsOtp);

        return ResponseEntity.ok(Map.of(
                "message", "Test OTP generated. No SMS was sent.",
                "customerId", customerId,
                "demoOtp", FIXED_TEST_OTP,
                "expiresInMinutes", OTP_EXPIRY_MINUTES
        ));
    }

    // Verify the fixed demo OTP
    @PostMapping("/verify/{customerId}")
    public ResponseEntity<?> verifyOtp(
            @PathVariable Long customerId,
            @RequestBody Map<String, String> request) {

        String enteredOtp = request.get("otp");

        if (enteredOtp == null || enteredOtp.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Please enter the OTP.")
            );
        }

        SmsOtp smsOtp = smsOtpRepository
                .findTopByCustomerIdOrderByIdDesc(customerId)
                .orElse(null);

        if (smsOtp == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                    Map.of(
                            "message",
                            "No OTP found. Generate an OTP first."
                    )
            );
        }

        if (smsOtp.isVerified()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "This OTP has already been used.")
            );
        }

        if (smsOtp.getExpiryTime().isBefore(LocalDateTime.now())) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "OTP expired. Generate a new OTP.")
            );
        }

        if (!FIXED_TEST_OTP.equals(enteredOtp)
                || !smsOtp.getOtp().equals(enteredOtp)) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Invalid OTP.")
            );
        }

        smsOtp.setVerified(true);
        smsOtpRepository.save(smsOtp);

        return ResponseEntity.ok(Map.of(
                "message", "Test mobile OTP verified successfully.",
                "customerId", customerId,
                "verified", true
        ));
    }
}
