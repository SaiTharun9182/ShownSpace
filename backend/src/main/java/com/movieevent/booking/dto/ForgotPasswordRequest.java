
package com.movieevent.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class ForgotPasswordRequest {

    @NotBlank(message = "Mobile number is required")
    @Pattern(
        regexp = "^(\\+91)?[6-9][0-9]{9}$",
        message = "Enter a valid Indian mobile number"
    )
    private String mobileNumber;

    public ForgotPasswordRequest() {
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
    }
}
