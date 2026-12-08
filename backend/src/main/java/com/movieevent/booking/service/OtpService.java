
package com.movieevent.booking.service;

import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.movieevent.booking.dto.OtpResponse;
import com.movieevent.booking.entity.User;
import com.movieevent.booking.repository.UserRepository;

@Service
public class OtpService {

    private static final long OTP_VALIDITY_MS = 5 * 60 * 1000;
    private static final long RESET_TOKEN_VALIDITY_MS = 5 * 60 * 1000;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final ConcurrentHashMap<String, OtpData> otpStore =
            new ConcurrentHashMap<>();

    private final ConcurrentHashMap<String, ResetData> resetStore =
            new ConcurrentHashMap<>();

    public OtpService(UserRepository userRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public OtpResponse generateOtp(String mobileNumber) {
        String normalizedMobile = normalizeMobile(mobileNumber);

        if (!userRepository.existsByMobileNumber(normalizedMobile)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No account found for this mobile number");
        }

        // Fixed OTP for local demo only.
        String otp = "123456";
        long expiresAt = System.currentTimeMillis() + OTP_VALIDITY_MS;

        otpStore.put(normalizedMobile, new OtpData(otp, expiresAt));

        return new OtpResponse(
                "OTP generated successfully for demo testing",
                otp,
                300
        );
    }

    public String verifyOtp(String mobileNumber, String enteredOtp) {
        String normalizedMobile = normalizeMobile(mobileNumber);
        OtpData data = otpStore.get(normalizedMobile);

        if (data == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP not found or already used. Request a new OTP");
        }

        if (System.currentTimeMillis() >= data.expiresAt) {
            otpStore.remove(normalizedMobile, data);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP has expired. Please request a new OTP");
        }

        if (!data.otp.equals(enteredOtp)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid OTP");
        }

        // Consume the OTP and issue a short-lived reset token.
        otpStore.remove(normalizedMobile, data);

        String resetToken = UUID.randomUUID().toString();
        long resetExpiresAt =
                System.currentTimeMillis() + RESET_TOKEN_VALIDITY_MS;

        resetStore.put(
                resetToken,
                new ResetData(normalizedMobile, resetExpiresAt)
        );

        return resetToken;
    }

    public void resetPassword(String resetToken, String newPassword) {
        ResetData resetData = resetStore.get(resetToken);

        if (resetData == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or already used reset token");
        }

        if (System.currentTimeMillis() >= resetData.expiresAt) {
            resetStore.remove(resetToken, resetData);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reset token has expired. Verify OTP again");
        }

        User user = userRepository
                .findByMobileNumber(resetData.mobileNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User profile not found"));

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must differ from the current password");
        }

        // Consume the reset token before saving the new password.
        if (!resetStore.remove(resetToken, resetData)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reset token has already been used");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private String normalizeMobile(String mobileNumber) {
        String normalized = mobileNumber.trim();

        if (normalized.startsWith("+91")) {
            normalized = normalized.substring(3);
        }

        return normalized;
    }

    private static class OtpData {
        private final String otp;
        private final long expiresAt;

        private OtpData(String otp, long expiresAt) {
            this.otp = otp;
            this.expiresAt = expiresAt;
        }
    }

    private static class ResetData {
        private final String mobileNumber;
        private final long expiresAt;

        private ResetData(String mobileNumber, long expiresAt) {
            this.mobileNumber = mobileNumber;
            this.expiresAt = expiresAt;
        }
    }
}
