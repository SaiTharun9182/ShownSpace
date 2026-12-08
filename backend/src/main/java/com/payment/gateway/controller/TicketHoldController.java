package com.payment.gateway.controller;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.service.TicketHoldService;

@RestController
@RequestMapping("/events-api/api/tickets")
public class TicketHoldController {

    private final TicketHoldService ticketHoldService;
    private final com.payment.gateway.service.EventService eventService;

    public TicketHoldController(
            TicketHoldService ticketHoldService,
            com.payment.gateway.service.EventService eventService) {
        this.ticketHoldService = ticketHoldService;
        this.eventService = eventService;
    }

    @PostMapping("/hold")
    public ResponseEntity<?> holdTickets(@RequestBody Map<String, Object> req) {
        try {
            String eventId = (String) req.get("eventId");
            String tierId = (String) req.get("tierId");
            String seatNumber = (String) req.get("seatNumber");
            String sessionId = (String) req.get("sessionId");

            int quantity = 1;
            if (req.get("quantity") instanceof Number) {
                quantity = ((Number) req.get("quantity")).intValue();
            } else if (req.get("quantity") != null) {
                quantity = Integer.parseInt(req.get("quantity").toString());
            }

            Map<String, Object> holdResult = ticketHoldService.acquireHold(eventId, tierId, seatNumber, quantity, sessionId);
            return ResponseEntity.ok(holdResult);
        } catch (IllegalStateException ex) {
            // 409 Conflict: Denied multiaccess
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "success", false,
                    "denied", true,
                    "message", ex.getMessage()
            ));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "message", "Ticket hold error: " + ex.getMessage()));
        }
    }

    @PostMapping("/release")
    public ResponseEntity<?> releaseHold(@RequestBody Map<String, String> req) {
        String holdToken = req.get("holdToken");
        ticketHoldService.releaseHold(holdToken);
        return ResponseEntity.ok(Map.of("success", true, "message", "Hold released."));
    }

    @GetMapping("/availability")
    public ResponseEntity<?> getAvailability(
            @RequestParam String eventId,
            @RequestParam(required = false) String tierId) {
        if (tierId != null && !tierId.isBlank() && !"all".equalsIgnoreCase(tierId)) {
            int seats = ticketHoldService.getEffectiveAvailableSeats(eventId, tierId);
            return ResponseEntity.ok(Map.of(
                    "eventId", eventId,
                    "tierId", tierId,
                    "availableSeats", seats,
                    "effectiveAvailableSeats", seats
            ));
        }

        // Return comprehensive event availability
        Map<String, Object> ev = eventService.getEventById(eventId);
        if (ev != null && !ev.isEmpty()) {
            java.util.List<Map<String, Object>> tierAvail = new java.util.ArrayList<>();
            Object ticketTypes = ev.get("ticketTypes");
            if (ticketTypes instanceof java.util.List<?>) {
                for (Object item : (java.util.List<?>) ticketTypes) {
                    if (item instanceof Map<?, ?>) {
                        Map<?, ?> tm = (Map<?, ?>) item;
                        String tId = String.valueOf(tm.get("id"));
                        String tName = String.valueOf(tm.get("name"));
                        int effective = ticketHoldService.getEffectiveAvailableSeats(eventId, tId);
                        tierAvail.add(Map.of(
                                "tierId", tId,
                                "tierName", tName,
                                "availableSeats", effective,
                                "effectiveAvailableSeats", effective
                        ));
                    }
                }
            }

            return ResponseEntity.ok(Map.of(
                    "eventId", eventId,
                    "eventTitle", ev.getOrDefault("title", ""),
                    "availableCapacity", ev.getOrDefault("availableCapacity", 0),
                    "tierAvailability", tierAvail
            ));
        }

        int seats = ticketHoldService.getEffectiveAvailableSeats(eventId, null);
        return ResponseEntity.ok(Map.of(
                "eventId", eventId,
                "tierId", "all",
                "availableSeats", seats,
                "effectiveAvailableSeats", seats
        ));
    }
}
