package com.payment.gateway.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Bridges notifications from payment-gateway into the authoritative
 * Notification module in MovieEventBooking.
 */
@Service
public class NotificationBridgeService {

    private static final Logger logger = LoggerFactory.getLogger(NotificationBridgeService.class);

    private final ObjectMapper objectMapper;
    private HttpClient httpClient;

    @Value("${ziniworld.auth.url:http://localhost:8082}")
    private String authServiceUrl;

    @Value("${ziniworld.internal.key:ziniworld-internal-sync-2026}")
    private String internalKey;

    public NotificationBridgeService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    private synchronized HttpClient getHttpClient() {
        if (httpClient == null) {
            httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(2))
                    .build();
        }
        return httpClient;
    }

    public void sendNotification(String mobileNumber, String title, String message, String type) {
        if (mobileNumber == null || mobileNumber.isBlank()) {
            return;
        }
        try {
            String body = objectMapper.writeValueAsString(Map.of(
                    "mobileNumber", mobileNumber.trim(),
                    "title", title,
                    "message", message,
                    "type", type != null ? type : "NIGHTLIFE_UPDATE"
            ));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(authServiceUrl + "/api/notifications/internal/dispatch"))
                    .timeout(Duration.ofSeconds(3))
                    .header("Content-Type", "application/json")
                    .header("X-ZiniWorld-Internal-Key", internalKey)
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                logger.warn("Notification dispatch returned HTTP {} for {}: {}",
                        response.statusCode(), mobileNumber, response.body());
            }
        } catch (Exception ex) {
            logger.warn("Could not dispatch notification to {} (MovieEventBooking may be offline): {}",
                    mobileNumber, ex.getMessage());
        }
    }
}
