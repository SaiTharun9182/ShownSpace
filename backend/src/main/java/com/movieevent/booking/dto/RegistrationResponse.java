package com.movieevent.booking.dto;

public class RegistrationResponse {

    private Long id;
    private String fullName;
    private String mobileNumber;
    private String role;
    private String message;

    public RegistrationResponse(
            Long id,
            String fullName,
            String mobileNumber,
            String role,
            String message) {
        this.id = id;
        this.fullName = fullName;
        this.mobileNumber = mobileNumber;
        this.role = role;
        this.message = message;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public String getRole() {
        return role;
    }

    public String getMessage() {
        return message;
    }
}