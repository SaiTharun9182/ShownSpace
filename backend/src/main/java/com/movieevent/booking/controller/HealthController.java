
package com.movieevent.booking.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    @GetMapping
    public Map<String, String> checkHealth() {
        return Map.of(
            "status", "success",
            "message", "Movie & Event Booking Backend is running!"
        );
    }
}
