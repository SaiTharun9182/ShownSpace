package com.movieevent.booking.security;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms}") long expirationMs) {

        this.signingKey = Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secret));
        this.expirationMs = expirationMs;
    }

    public String generateToken(String mobileNumber, String role) {

        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(mobileNumber)
                .claim("role", role)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }


public boolean isTokenValid(String token) {
    try {
        Claims claims = extractClaims(token);

        return claims.getSubject() != null
                && claims.getExpiration() != null
                && claims.getExpiration().after(new Date());

    } catch (io.jsonwebtoken.ExpiredJwtException exception) {
        System.out.println("JWT validation failed: token expired");
        return false;

    } catch (io.jsonwebtoken.security.SignatureException exception) {
        System.out.println("JWT validation failed: signature mismatch");
        return false;

    } catch (io.jsonwebtoken.JwtException
             | IllegalArgumentException exception) {
        System.out.println("JWT validation failed: "
                + exception.getClass().getSimpleName());
        return false;
    }
}

}