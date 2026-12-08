
package com.movieevent.booking.dto;

public class OtpResponse {

    private String message;
    private String otp;
    private long expiresInSeconds;

    public OtpResponse(String message, String otp, long expiresInSeconds) {
        this.message = message;
        this.otp = otp;
        this.expiresInSeconds = expiresInSeconds;
    }

    public String getMessage() {
        return message;
    }

    public String getOtp() {
        return otp;
    }

    public long getExpiresInSeconds() {
        return expiresInSeconds;
    }
}
