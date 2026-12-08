
package com.movieevent.booking.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            .authorizeHttpRequests(auth -> auth

                // Events and Sports APIs retain their standalone-service access behavior.
                .requestMatchers("/events-api/**", "/sports-api/**").permitAll()

                // Public endpoints (the React frontend is served separately)
                .requestMatchers(
                    "/",
                    "/api/health",
                    "/api/auth/**",
                    "/api/companion/**",
                    "/api/shows",
                    "/api/shows/**",
                    "/h2-console/**",
                    "/error"
                ).permitAll()

                // Browsing for the React app is public; booking (POST /api/web/bookings) needs a login
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/web/**"
                ).permitAll()

                // Public movie browsing
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/movies",
                    "/api/movies/**"
                ).permitAll()

                // Admin-only navigation location creation
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/navigation/theatres/*/locations"
                ).hasRole("ADMIN")

                // Admin-only booking check-in
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/bookings/*/check-in"
                ).hasRole("ADMIN")

                // Public event browsing and coupon listing
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/events",
                    "/api/events/**",
                    "/api/coupons"
                ).permitAll()

                // Admin-only endpoints
                .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/movies",
                    "/api/movies/**",
                    "/api/events",
                    "/api/coupons",
                    "/api/advance-booking-alerts/movie/*/mark-notified",
                    "/api/event-bookings/check-in"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/movies",
                    "/api/movies/**",
                    "/api/events/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/movies",
                    "/api/movies/**",
                    "/api/events/**"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/navigation/theatres/*/paths"
                ).hasRole("ADMIN")

                .requestMatchers(
                    HttpMethod.PATCH,
                    "/api/coupons/*/deactivate",
                    "/api/group-bookings/*/status"
                ).hasRole("ADMIN")

                // All remaining endpoints require authentication
                .anyRequest().authenticated()
            )

            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint(
                    new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
            )

            .headers(headers ->
                headers.frameOptions(frame -> frame.sameOrigin()))

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
