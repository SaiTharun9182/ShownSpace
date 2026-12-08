
package com.movieevent.booking.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.movieevent.booking.dto.ForgotPasswordRequest;
import com.movieevent.booking.dto.OtpResponse;
import com.movieevent.booking.dto.ResetPasswordRequest;
import com.movieevent.booking.dto.VerifyOtpRequest;
import com.movieevent.booking.service.OtpService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class ForgotPasswordController {

    private final OtpService otpService;

    public ForgotPasswordController(OtpService otpService) {
        this.otpService = otpService;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<OtpResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        OtpResponse response =
                otpService.generateOtp(request.getMobileNumber());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request) {

        String resetToken = otpService.verifyOtp(
                request.getMobileNumber(),
                request.getOtp());

        return ResponseEntity.ok(Map.of(
                "message", "OTP verified successfully",
                "resetToken", resetToken,
                "expiresInSeconds", 300));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        otpService.resetPassword(
                request.getResetToken(),
                request.getNewPassword());

        return ResponseEntity.ok(
                Map.of("message", "Password reset successfully"));
    }
}
