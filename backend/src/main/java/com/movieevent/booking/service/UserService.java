
package com.movieevent.booking.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.movieevent.booking.dto.UserProfileResponse;
import com.movieevent.booking.entity.User;
import com.movieevent.booking.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    

    public UserService(UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
this.userRepository = userRepository;
this.passwordEncoder = passwordEncoder;
}
    public void changePassword(Authentication authentication,
            String currentPassword,
            String newPassword) {

String mobileNumber = authentication.getName();

User user = userRepository.findByMobileNumber(mobileNumber)
.orElseThrow(() -> new ResponseStatusException(
HttpStatus.NOT_FOUND, "User profile not found"));

if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
throw new ResponseStatusException(
HttpStatus.BAD_REQUEST, "Current password is incorrect");
}

if (newPassword == null || newPassword.isBlank()) {
throw new ResponseStatusException(
HttpStatus.BAD_REQUEST, "New password is required");
}

if (newPassword.length() < 8 || newPassword.length() > 72) {
throw new ResponseStatusException(
HttpStatus.BAD_REQUEST,
"New password must be between 8 and 72 characters");
}

if (passwordEncoder.matches(newPassword, user.getPassword())) {
throw new ResponseStatusException(
HttpStatus.BAD_REQUEST,
"New password must differ from the current password");
}

user.setPassword(passwordEncoder.encode(newPassword));
userRepository.save(user);
}

    public UserProfileResponse getMyProfile(
            Authentication authentication) {

        String mobileNumber = authentication.getName();

        User user = userRepository
                .findByMobileNumber(mobileNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User profile not found"));

        return new UserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getMobileNumber(),
                user.getRole()
        );
    }

    public UserProfileResponse updateMyProfile(
            Authentication authentication,
            String fullName) {

        if (fullName == null || fullName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full name is required");
        }

        String updatedName = fullName.trim();

        if (updatedName.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Full name must not exceed 100 characters");
        }

        String mobileNumber = authentication.getName();

        User user = userRepository
                .findByMobileNumber(mobileNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User profile not found"));

        user.setFullName(updatedName);

        User updatedUser = userRepository.save(user);

        return new UserProfileResponse(
                updatedUser.getId(),
                updatedUser.getFullName(),
                updatedUser.getMobileNumber(),
                updatedUser.getRole()
        );
    }
}
