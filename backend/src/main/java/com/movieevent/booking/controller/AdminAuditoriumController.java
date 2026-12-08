
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.AuditoriumRequest;
import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.service.AdminAuditoriumService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/auditoriums")
public class AdminAuditoriumController {

    private final AdminAuditoriumService adminAuditoriumService;

    public AdminAuditoriumController(
            AdminAuditoriumService adminAuditoriumService) {
        this.adminAuditoriumService = adminAuditoriumService;
    }

    @GetMapping
    public ResponseEntity<List<Auditorium>> getAllAuditoriums() {
        return ResponseEntity.ok(
                adminAuditoriumService.getAllAuditoriums());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Auditorium> getAuditoriumById(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminAuditoriumService.getAuditoriumById(id));
    }

    @PostMapping
    public ResponseEntity<Auditorium> createAuditorium(
            @RequestBody AuditoriumRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminAuditoriumService.createAuditorium(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Auditorium> updateAuditorium(
            @PathVariable Long id,
            @RequestBody AuditoriumRequest request) {
        return ResponseEntity.ok(
                adminAuditoriumService.updateAuditorium(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Auditorium> deactivateAuditorium(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminAuditoriumService.deactivateAuditorium(id));
    }
}
