package com.movieevent.booking.controller;

import com.movieevent.booking.dto.EventRequest;
import com.movieevent.booking.entity.Event;
import com.movieevent.booking.service.EventService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Event create(@Valid @RequestBody EventRequest request) {
        return eventService.create(request);
    }

    @GetMapping
    public List<Event> getAll() {
        return eventService.getAllActive();
    }

    @GetMapping("/{id}")
    public Event getById(@PathVariable Long id) {
        return eventService.getById(id);
    }

    @GetMapping("/category/{category}")
    public List<Event> searchByCategory(
            @PathVariable String category) {
        return eventService.searchByCategory(category);
    }

    @GetMapping("/search")
    public List<Event> searchByTitle(
            @RequestParam String title) {
        return eventService.searchByTitle(title);
    }

    @PutMapping("/{id}")
    public Event update(
            @PathVariable Long id,
            @Valid @RequestBody EventRequest request) {
        return eventService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id) {
        eventService.deactivate(id);
    }
}