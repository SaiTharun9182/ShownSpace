
package com.movieevent.booking.controller;

import com.movieevent.booking.service.TicketService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping("/{bookingReference}")
    public ResponseEntity<Map<String, Object>> generateTicket(
            @PathVariable String bookingReference,
            Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.generateTicket(
                        bookingReference,
                        authentication));
    }
}
