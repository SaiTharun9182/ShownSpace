
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.TheatreRequest;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.service.AdminTheatreService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/theatres")
public class AdminTheatreController {

    private final AdminTheatreService adminTheatreService;

    public AdminTheatreController(
            AdminTheatreService adminTheatreService) {
        this.adminTheatreService = adminTheatreService;
    }

    @GetMapping
    public ResponseEntity<List<Theatre>> getAllTheatres() {
        return ResponseEntity.ok(
                adminTheatreService.getAllTheatres());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Theatre> getTheatreById(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminTheatreService.getTheatreById(id));
    }

    @PostMapping
    public ResponseEntity<Theatre> createTheatre(
            @RequestBody TheatreRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminTheatreService.createTheatre(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Theatre> updateTheatre(
            @PathVariable Long id,
            @RequestBody TheatreRequest request) {
        return ResponseEntity.ok(
                adminTheatreService.updateTheatre(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Theatre> deactivateTheatre(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminTheatreService.deactivateTheatre(id));
    }
}
