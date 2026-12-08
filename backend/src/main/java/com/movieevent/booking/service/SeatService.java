
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Auditorium;

import com.movieevent.booking.entity.Seat;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.SeatRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.movieevent.booking.dto.BulkSeatRequest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;

import java.util.List;

@Service
public class SeatService {

    private final SeatRepository seatRepository;
    private final AuditoriumRepository auditoriumRepository;

    public SeatService(
            SeatRepository seatRepository,
            AuditoriumRepository auditoriumRepository) {
        this.seatRepository = seatRepository;
        this.auditoriumRepository = auditoriumRepository;
    }

    @Transactional
    public Seat addSeat(Long auditoriumId, Seat seat) {

        Auditorium auditorium = auditoriumRepository.findById(auditoriumId)
                .filter(Auditorium::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active auditorium not found"));

        if (seat.getRowLabel() == null || seat.getRowLabel().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Row label is required");
        }

        String rowLabel = seat.getRowLabel().trim().toUpperCase();

        if (!rowLabel.matches("[A-Z]{1,5}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Row label must contain 1 to 5 English letters");
        }

        if (seat.getSeatNumber() == null || seat.getSeatNumber() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seat number must be greater than zero");
        }

        if (seatRepository.existsByAuditorium_IdAndRowLabelIgnoreCaseAndSeatNumber(
                auditoriumId, rowLabel, seat.getSeatNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "This seat already exists");
        }

        long existingSeats = seatRepository
                .findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
                        auditoriumId)
                .size();

        if (existingSeats >= auditorium.getTotalSeats()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Auditorium has reached its configured seat capacity");
        }

        String category = seat.getCategory();

        if (category == null || category.isBlank()) {
            category = "REGULAR";
        }

        category = category.trim().toUpperCase();

        if (!List.of("REGULAR", "PREMIUM", "RECLINER").contains(category)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category must be REGULAR, PREMIUM, or RECLINER");
        }

        seat.setId(null);
        seat.setAuditorium(auditorium);
        seat.setRowLabel(rowLabel);
        seat.setCategory(category);
        seat.setActive(true);

        return seatRepository.save(seat);
    }

@Transactional
public java.util.Map<String, Object> generateSeats(
        Long auditoriumId, BulkSeatRequest request) {

    Auditorium auditorium = auditoriumRepository.findById(auditoriumId)
            .filter(Auditorium::isActive)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Active auditorium not found"));

    if (request.getRowLabels() == null
            || request.getRowLabels().isEmpty()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "At least one row label is required");
    }

    if (request.getSeatsPerRow() == null
            || request.getSeatsPerRow() <= 0) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Seats per row must be greater than zero");
    }

    if (request.getRowLabels().size() > 26) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "A maximum of 26 rows is supported (A-Z)");
    }

    Set<String> rows = new HashSet<>();

    for (String row : request.getRowLabels()) {
        if (row == null || !row.trim().matches("[A-Za-z]{1,5}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid row label");
        }

        String normalized = row.trim().toUpperCase();

        if (!rows.add(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duplicate row label: " + normalized);
        }
    }

    String category = request.getCategory();

    if (category == null || category.isBlank()) {
        category = "REGULAR";
    }

    category = category.trim().toUpperCase();

    if (!Set.of("REGULAR", "PREMIUM", "RECLINER").contains(category)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid seat category");
    }

    long currentCount = seatRepository
            .findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
                    auditoriumId)
            .size();

    long requestedPositions =
            (long) rows.size() * request.getSeatsPerRow();

    Set<String> existingPositions = new HashSet<>();

    seatRepository
            .findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
                    auditoriumId)
            .forEach(seat -> existingPositions.add(
                    seat.getRowLabel().toUpperCase()
                            + "-" + seat.getSeatNumber()));

    List<Seat> seatsToCreate = new ArrayList<>();
    int skipped = 0;

    for (String row : rows) {
        for (int number = 1;
                number <= request.getSeatsPerRow(); number++) {

            String position = row + "-" + number;

            if (existingPositions.contains(position)) {
                skipped++;
                continue;
            }

            Seat seat = new Seat();
            seat.setAuditorium(auditorium);
            seat.setRowLabel(row);
            seat.setSeatNumber(number);
            seat.setCategory(category);
            seat.setActive(true);

            seatsToCreate.add(seat);
        }
    }

    if (currentCount + seatsToCreate.size() > auditorium.getTotalSeats()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Generated seats would exceed auditorium capacity");
    }

    seatRepository.saveAll(seatsToCreate);

    java.util.Map<String, Object> response =
            new java.util.LinkedHashMap<>();

    response.put("message", "Bulk seat generation completed");
    response.put("auditoriumId", auditoriumId);
    response.put("requestedPositions", requestedPositions);
    response.put("createdSeats", seatsToCreate.size());
    response.put("skippedExistingSeats", skipped);
    response.put("totalActiveSeats",
            currentCount + seatsToCreate.size());

    return response;
}


    @Transactional(readOnly = true)
    public List<Seat> getSeatsByAuditorium(Long auditoriumId) {

        auditoriumRepository.findById(auditoriumId)
                .filter(Auditorium::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active auditorium not found"));

        return seatRepository
                .findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
                        auditoriumId);
    }

    @Transactional(readOnly = true)
    public Seat getSeatById(Long seatId) {

        return seatRepository.findById(seatId)
                .filter(Seat::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Seat not found"));
    }
}
