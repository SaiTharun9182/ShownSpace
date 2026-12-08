package com.movieevent.booking.service;

import com.movieevent.booking.dto.EventRequest;
import com.movieevent.booking.entity.Event;
import com.movieevent.booking.repository.EventRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;

    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Transactional
    public Event create(EventRequest request) {
        validateDates(request);

        Event event = new Event();
        copyRequest(request, event);

        event.setAvailableCapacity(request.getTotalCapacity());
        event.setActive(true);

        return eventRepository.save(event);
    }

    public List<Event> getAllActive() {
        return eventRepository.findByActiveTrueOrderByStartDateTimeAsc();
    }

    public Event getById(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Event not found"
                ));

        if (!event.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Event not found"
            );
        }

        return event;
    }

    public List<Event> searchByCategory(String category) {
        return eventRepository
                .findByCategoryIgnoreCaseAndActiveTrueOrderByStartDateTimeAsc(
                        category
                );
    }

    public List<Event> searchByTitle(String title) {
        return eventRepository.findByTitleContainingIgnoreCaseAndActiveTrue(
                title
        );
    }

    @Transactional
    public Event update(Long id, EventRequest request) {
        validateDates(request);

        Event event = getById(id);

        int alreadyBooked =
                event.getTotalCapacity() - event.getAvailableCapacity();

        if (request.getTotalCapacity() < alreadyBooked) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Capacity cannot be lower than the number of tickets already booked"
            );
        }

        copyRequest(request, event);

        event.setAvailableCapacity(
                request.getTotalCapacity() - alreadyBooked
        );

        return eventRepository.save(event);
    }

    @Transactional
    public void deactivate(Long id) {
        Event event = getById(id);
        event.setActive(false);
        eventRepository.save(event);
    }

    private void validateDates(EventRequest request) {
        if (!request.getEndDateTime().isAfter(request.getStartDateTime())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event end date and time must be after the start date and time"
            );
        }
    }

    private void copyRequest(EventRequest request, Event event) {
        event.setTitle(request.getTitle().trim());
        event.setDescription(request.getDescription());
        event.setCategory(request.getCategory().trim());
        event.setVenue(request.getVenue().trim());
        event.setStartDateTime(request.getStartDateTime());
        event.setEndDateTime(request.getEndDateTime());
        event.setTicketPrice(request.getTicketPrice());
        event.setTotalCapacity(request.getTotalCapacity());
    }
}