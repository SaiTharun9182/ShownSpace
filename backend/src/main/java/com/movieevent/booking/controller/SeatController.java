
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.Seat;
import com.movieevent.booking.service.SeatService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import com.movieevent.booking.dto.BulkSeatRequest;
@RestController
public class SeatController {

    private final SeatService seatService;

    public SeatController(SeatService seatService) {
        this.seatService = seatService;
    }

    @PostMapping("/api/auditoriums/{auditoriumId}/seats")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> addSeat(
            @PathVariable Long auditoriumId,
            @RequestBody Seat seat) {

        Seat savedSeat = seatService.addSeat(auditoriumId, seat);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Seat created successfully");
        response.put("id", savedSeat.getId());
        response.put("auditoriumId", auditoriumId);
        response.put("rowLabel", savedSeat.getRowLabel());
        response.put("seatNumber", savedSeat.getSeatNumber());
        response.put("category", savedSeat.getCategory());
        response.put("active", savedSeat.isActive());

        return response;
    }

    @GetMapping("/api/auditoriums/{auditoriumId}/seats")
    public List<Map<String, Object>> getSeatsByAuditorium(
            @PathVariable Long auditoriumId) {

        return seatService.getSeatsByAuditorium(auditoriumId)
                .stream()
                .map(seat -> {
                    Map<String, Object> response = new LinkedHashMap<>();
                    response.put("id", seat.getId());
                    response.put("auditoriumId",
                            seat.getAuditorium().getId());
                    response.put("rowLabel", seat.getRowLabel());
                    response.put("seatNumber", seat.getSeatNumber());
                    response.put("category", seat.getCategory());
                    response.put("active", seat.isActive());
                    return response;
                })
                .toList();
    }

    @GetMapping("/api/seats/{seatId}")
    public Map<String, Object> getSeatById(
            @PathVariable Long seatId) {

        Seat seat = seatService.getSeatById(seatId);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", seat.getId());
        response.put("auditoriumId", seat.getAuditorium().getId());
        response.put("rowLabel", seat.getRowLabel());
        response.put("seatNumber", seat.getSeatNumber());
        response.put("category", seat.getCategory());
        response.put("active", seat.isActive());

        return response;
    }

@PostMapping("/api/auditoriums/{auditoriumId}/seats/bulk")
public java.util.Map<String, Object> generateSeats(
        @PathVariable Long auditoriumId,
        @RequestBody BulkSeatRequest request) {

    return seatService.generateSeats(auditoriumId, request);
}

}
