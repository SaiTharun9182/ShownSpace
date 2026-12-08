
package com.movieevent.booking.service;

import com.movieevent.booking.dto.BookingResponse;
import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.repository.BookingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminBookingService {

    private final BookingRepository bookingRepository;

    public AdminBookingService(BookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    // Get all bookings
    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get booking by ID
    public BookingResponse getBookingById(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found with ID: " + id
                ));

        return convertToResponse(booking);
    }

    // Search booking by reference
    public BookingResponse getBookingByReference(String reference) {
        Booking booking = bookingRepository.findByBookingReference(reference)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found with reference: " + reference
                ));

        return convertToResponse(booking);
    }

    // Filter bookings by status
    public List<BookingResponse> getBookingsByStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking status is required"
            );
        }

        return bookingRepository
                .findByStatusIgnoreCaseOrderByCreatedAtDesc(status.trim())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Convert entity to response DTO
    private BookingResponse convertToResponse(Booking booking) {
        BookingResponse response = new BookingResponse();

        response.setBookingId(booking.getId());
        response.setBookingReference(booking.getBookingReference());
        response.setMobileNumber(booking.getMobileNumber());
        response.setTotalSeats(booking.getTotalSeats());
        response.setTotalAmount(booking.getTotalAmount());
        response.setStatus(booking.getStatus());
        response.setCreatedAt(booking.getCreatedAt());

        if (booking.getMovieShow() != null) {
            var show = booking.getMovieShow();

            response.setShowDate(show.getShowDate());
            response.setStartTime(show.getStartTime());
            response.setEndTime(show.getEndTime());

            if (show.getMovie() != null) {
                response.setMovieTitle(show.getMovie().getTitle());
            }

            if (show.getAuditorium() != null) {
                var auditorium = show.getAuditorium();

                response.setAuditoriumName(auditorium.getName());

                if (auditorium.getTheatre() != null) {
                    response.setTheatreName(
                            auditorium.getTheatre().getName()
                    );
                }
            }
        }

        return response;
    }
}
