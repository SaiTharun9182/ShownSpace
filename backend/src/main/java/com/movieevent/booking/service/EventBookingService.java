package com.movieevent.booking.service;

import com.movieevent.booking.dto.EventBookingRequest;
import com.movieevent.booking.entity.Event;
import com.movieevent.booking.entity.EventBooking;
import com.movieevent.booking.repository.EventBookingRepository;
import com.movieevent.booking.repository.EventRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventBookingService {

    private final EventBookingRepository bookingRepository;
    private final EventRepository eventRepository;

    public EventBookingService(
            EventBookingRepository bookingRepository,
            EventRepository eventRepository) {
        this.bookingRepository = bookingRepository;
        this.eventRepository = eventRepository;
    }

    @Transactional
    public EventBooking bookTickets(EventBookingRequest request) {

        Event event = eventRepository.findById(request.getEventId())
                .filter(Event::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active event not found"
                ));

        if (!event.getStartDateTime().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket booking is closed because the event has started"
            );
        }

        if (event.getAvailableCapacity() < request.getTicketQuantity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Not enough tickets available"
            );
        }

        BigDecimal total = event.getTicketPrice().multiply(
                BigDecimal.valueOf(request.getTicketQuantity())
        );

        EventBooking booking = new EventBooking();
        booking.setEventId(event.getId());
        booking.setCustomerMobile(request.getCustomerMobile().trim());
        booking.setTicketQuantity(request.getTicketQuantity());
        booking.setTotalAmount(total);
        booking.setStatus("CONFIRMED");

        event.setAvailableCapacity(
                event.getAvailableCapacity() - request.getTicketQuantity()
        );

        eventRepository.save(event);

        return bookingRepository.save(booking);
    }

    public List<EventBooking> getCustomerBookings(String mobile) {
        return bookingRepository
                .findByCustomerMobileOrderByBookedAtDesc(mobile);
    }

    public EventBooking getBooking(String reference) {
        return bookingRepository.findByBookingReference(reference)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Event booking not found"
                ));
    }

    @Transactional
    public EventBooking cancelBooking(String reference) {
        EventBooking booking = getBooking(reference);

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only confirmed bookings can be cancelled"
            );
        }

        Event event = eventRepository.findById(booking.getEventId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Event not found"
                ));

        if (booking.isCheckedIn()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A checked-in ticket cannot be cancelled"
            );
        }

        booking.setStatus("CANCELLED");

        event.setAvailableCapacity(
                Math.min(
                        event.getTotalCapacity(),
                        event.getAvailableCapacity()
                                + booking.getTicketQuantity()
                )
        );

        eventRepository.save(event);
        return bookingRepository.save(booking);
    }

    @Transactional
    public EventBooking checkIn(String qrToken) {
        EventBooking booking = bookingRepository.findByQrToken(qrToken)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Invalid QR token"
                ));

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This ticket is not valid for check-in"
            );
        }

        if (booking.isCheckedIn()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This ticket has already been scanned"
            );
        }

        booking.setCheckedIn(true);
        booking.setCheckedInAt(LocalDateTime.now());

        return bookingRepository.save(booking);
    }
}