package com.payment.gateway.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Date;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Stateless HMAC-SHA256 JWT validator compatible with tokens issued by MovieEventBooking.
 */
@Component
public class JwtTokenValidator {

    private final byte[] secretBytes;
    private final ObjectMapper objectMapper;

    public JwtTokenValidator(
            @Value("${jwt.secret}") String base64Secret,
            ObjectMapper objectMapper) {
        this.secretBytes = Base64.getDecoder().decode(base64Secret);
        this.objectMapper = objectMapper;
    }

    public static class AuthPrincipal {
        private final String mobileNumber;
        private final String role;
        private final String fullName;
        private final String email;

        public AuthPrincipal(String mobileNumber, String role, String fullName, String email) {
            this.mobileNumber = mobileNumber;
            this.role = role;
            this.fullName = fullName;
            this.email = email;
        }

        public String getMobileNumber() { return mobileNumber; }
        public String getRole() { return role; }
        public String getFullName() { return fullName; }
        public String getEmail() { return email; }

        public boolean hasRole(String... allowedRoles) {
            if (role == null) return false;
            for (String allowed : allowedRoles) {
                if (role.equalsIgnoreCase(allowed)) return true;
            }
            return false;
        }
    }

    public AuthPrincipal parseAndValidate(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authorizationHeader.substring(7).trim();
        if (token.isEmpty()) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        try {
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            Map<String, Object> header = objectMapper.readValue(headerBytes, new TypeReference<Map<String, Object>>() {});
            String alg = header.get("alg") != null ? String.valueOf(header.get("alg")).toUpperCase() : "HS256";
            String hmacAlg;
            if ("HS384".equals(alg)) {
                hmacAlg = "HmacSHA384";
            } else if ("HS512".equals(alg)) {
                hmacAlg = "HmacSHA512";
            } else if ("HS256".equals(alg)) {
                hmacAlg = "HmacSHA256";
            } else {
                return null;
            }

            String signingInput = parts[0] + "." + parts[1];
            Mac mac = Mac.getInstance(hmacAlg);
            mac.init(new SecretKeySpec(secretBytes, hmacAlg));
            byte[] expectedSig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
            byte[] actualSig = Base64.getUrlDecoder().decode(parts[2]);

            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return null;
            }

            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<Map<String, Object>>() {});

            Object expObj = claims.get("exp");
            if (expObj instanceof Number) {
                long expMs = ((Number) expObj).longValue() * 1000L;
                if (new Date(expMs).before(new Date())) {
                    return null;
                }
            } else {
                return null;
            }

            String sub = claims.get("sub") != null ? String.valueOf(claims.get("sub")) : null;
            String role = claims.get("role") != null ? String.valueOf(claims.get("role")) : "CUSTOMER";
            String fullName = claims.get("fullName") != null ? String.valueOf(claims.get("fullName")) : null;
            String email = claims.get("email") != null ? String.valueOf(claims.get("email")) : null;

            if (sub == null || sub.isBlank()) {
                return null;
            }
            return new AuthPrincipal(sub, role, fullName, email);
        } catch (Exception ex) {
            return null;
        }
    }
}

