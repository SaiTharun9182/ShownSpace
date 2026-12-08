package com.payment.gateway.controller;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.entity.CouponEntity;
import com.payment.gateway.service.CouponService;
import com.payment.gateway.service.EventService;

@RestController
@RequestMapping("/events-api/api/events")
public class EventController {

    private final EventService eventService;
    private final CouponService couponService;

    public EventController(EventService eventService, CouponService couponService) {
        this.eventService = eventService;
        this.couponService = couponService;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllEvents(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String priceRange,
            @RequestParam(required = false) String format,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String date) {

        List<Map<String, Object>> events = eventService.getAllEvents(
                city, category, search, sort, priceRange, format, language, date);
        return ResponseEntity.ok(events);
    }

    @GetMapping("/featured")
    public ResponseEntity<List<Map<String, Object>>> getFeaturedEvents() {
        return ResponseEntity.ok(eventService.getFeaturedEvents());
    }

    @GetMapping("/{slug}")
    public ResponseEntity<?> getEventBySlug(@PathVariable String slug) {
        Map<String, Object> event = eventService.getEventBySlug(slug);
        if (event == null) {
            // Also check by ID if slug was passed as ID
            event = eventService.getEventById(slug);
        }
        if (event == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Event not found with slug: " + slug));
        }
        return ResponseEntity.ok(event);
    }

    @GetMapping("/id/{id}")
    public ResponseEntity<?> getEventById(@PathVariable String id) {
        Map<String, Object> event = eventService.getEventById(id);
        if (event == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Event not found with id: " + id));
        }
        return ResponseEntity.ok(event);
    }

    @GetMapping("/{id}/related")
    public ResponseEntity<List<Map<String, Object>>> getRelatedEvents(
            @PathVariable String id,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String city) {
        return ResponseEntity.ok(eventService.getRelatedEvents(id, category, city));
    }

    @GetMapping("/{slug}/coupons")
    public ResponseEntity<List<CouponEntity>> getCouponsForEvent(@PathVariable String slug) {
        Map<String, Object> event = eventService.getEventBySlug(slug);
        if (event == null) {
            event = eventService.getEventById(slug);
        }
        String categorySlug = null;
        if (event != null && event.get("category") instanceof Map) {
            categorySlug = (String) ((Map<?, ?>) event.get("category")).get("slug");
        }
        return ResponseEntity.ok(couponService.getCouponsForCategory(categorySlug));
    }
}
