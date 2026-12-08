
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.RegisterRequest;
import com.movieevent.booking.dto.RegistrationResponse;
import com.movieevent.booking.dto.LoginRequest;
import com.movieevent.booking.dto.LoginResponse;
import com.movieevent.booking.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // User Registration API
    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        RegistrationResponse response =
                authService.register(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // User Login API
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        LoginResponse response =
                authService.login(request);

        return ResponseEntity.ok(response);
    }
}
