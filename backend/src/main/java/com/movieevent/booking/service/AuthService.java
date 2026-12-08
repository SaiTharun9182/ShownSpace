
package com.movieevent.booking.service;

import com.movieevent.booking.dto.RegisterRequest;
import com.movieevent.booking.dto.LoginRequest;
import com.movieevent.booking.dto.LoginResponse;
import com.movieevent.booking.dto.RegistrationResponse;
import com.movieevent.booking.entity.User;
import com.movieevent.booking.repository.UserRepository;
import com.movieevent.booking.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final JwtService jwtService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AuthService(
            UserRepository userRepository,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    public RegistrationResponse register(RegisterRequest request) {

        String mobile = request.getMobileNumber().trim();

        if (mobile.startsWith("+91")) {
            mobile = mobile.substring(3);
        }

        if (userRepository.existsByMobileNumber(mobile)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This mobile number is already registered"
            );
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setMobileNumber(mobile);
        user.setPassword(
                passwordEncoder.encode(request.getPassword())
        );

        User savedUser = userRepository.save(user);

        return new RegistrationResponse(
                savedUser.getId(),
                savedUser.getFullName(),
                savedUser.getMobileNumber(),
                savedUser.getRole(),
                "Registration successful"
        );
    }

    public LoginResponse login(LoginRequest request) {

        String mobile = request.getMobileNumber().trim();

        if (mobile.startsWith("+91")) {
            mobile = mobile.substring(3);
        }

        User user = userRepository.findByMobileNumber(mobile)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid mobile number or password"
                ));

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        );

        if (!passwordMatches) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid mobile number or password"
            );
        }

        String token = jwtService.generateToken(
                user.getMobileNumber(),
                user.getRole()
        );

        return new LoginResponse(
                user.getId(),
                user.getFullName(),
                user.getMobileNumber(),
                user.getRole(),
                "Login successful",
                token
        );
    }
}
