
package com.movieevent.booking.dto;

public class UserProfileResponse {

    private Long id;
    private String fullName;
    private String mobileNumber;
    private String role;

    public UserProfileResponse(
            Long id,
            String fullName,
            String mobileNumber,
            String role) {
        this.id = id;
        this.fullName = fullName;
        this.mobileNumber = mobileNumber;
        this.role = role;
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
}
