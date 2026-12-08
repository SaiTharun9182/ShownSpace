
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.service.AuditoriumService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
public class AuditoriumController {

    private final AuditoriumService auditoriumService;

    public AuditoriumController(AuditoriumService auditoriumService) {
        this.auditoriumService = auditoriumService;
    }

    @PostMapping("/api/theatres/{theatreId}/auditoriums")
    public ResponseEntity<Map<String, Object>> addAuditorium(
            @PathVariable Long theatreId,
            @RequestBody Auditorium auditorium) {

        Auditorium saved = auditoriumService.addAuditorium(
                theatreId, auditorium);

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("theatreId", theatreId);
        response.put("name", saved.getName());
        response.put("totalSeats", saved.getTotalSeats());
        response.put("active", saved.isActive());
        response.put("message", "Auditorium created successfully");

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/api/theatres/{theatreId}/auditoriums")
    public ResponseEntity<List<Map<String, Object>>> getAuditoriums(
            @PathVariable Long theatreId) {

        List<Map<String, Object>> response =
                auditoriumService.getAuditoriumsByTheatre(theatreId)
                        .stream()
                        .map(auditorium -> {
                            Map<String, Object> item = new HashMap<>();
                            item.put("id", auditorium.getId());
                            item.put("theatreId",
                                    auditorium.getTheatre().getId());
                            item.put("name", auditorium.getName());
                            item.put("totalSeats",
                                    auditorium.getTotalSeats());
                            item.put("active", auditorium.isActive());
                            return item;
                        })
                        .toList();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/auditoriums/{id}")
    public ResponseEntity<Map<String, Object>> getAuditorium(
            @PathVariable Long id) {

        Auditorium auditorium =
                auditoriumService.getAuditoriumById(id);

        Map<String, Object> response = new HashMap<>();
        response.put("id", auditorium.getId());
        response.put("theatreId", auditorium.getTheatre().getId());
        response.put("name", auditorium.getName());
        response.put("totalSeats", auditorium.getTotalSeats());
        response.put("active", auditorium.isActive());

        return ResponseEntity.ok(response);
    }
}
