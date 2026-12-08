
package com.movieevent.booking.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.repository.BookingRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;



@Service
public class TicketService {

    private final BookingRepository bookingRepository;

    public TicketService(BookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }
    
    @Transactional
    public Map<String, Object> validateTicket(
            String bookingReference,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Please log in");
        }

        Booking booking = bookingRepository
                .findByBookingReference(bookingReference)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Ticket not found"));

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only confirmed tickets can be checked in");
        }

        if (booking.isCheckedIn()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This ticket has already been checked in");
        }

        booking.setCheckedIn(true);
        bookingRepository.save(booking);

        Map<String, Object> response = new HashMap<>();
        response.put("bookingReference", booking.getBookingReference());
        response.put("movieTitle",
                booking.getMovieShow().getMovie().getTitle());
        response.put("status", booking.getStatus());
        response.put("checkedIn", true);
        response.put("message", "Ticket check-in successful");

        return response;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> generateTicket(
            String bookingReference,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Login required");
        }

        String mobileNumber = authentication.getName();

        Booking booking = bookingRepository
                .findByBookingReference(bookingReference)
                .filter(item ->
                        item.getMobileNumber().equals(mobileNumber))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "QR ticket is available only for confirmed bookings");
        }

        // Keep the QR payload minimal; do not encode personal details.
        String qrContent = "SHOWTIME-TICKET:"
                + booking.getBookingReference();

        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();

            BitMatrix matrix = qrCodeWriter.encode(
                    qrContent,
                    BarcodeFormat.QR_CODE,
                    300,
                    300);

            ByteArrayOutputStream output = new ByteArrayOutputStream();

            MatrixToImageWriter.writeToStream(
                    matrix, "PNG", output);

            String qrBase64 = Base64.getEncoder()
                    .encodeToString(output.toByteArray());

            Map<String, Object> response = new HashMap<>();
            response.put("bookingReference",
                    booking.getBookingReference());
            response.put("movieTitle",
                    booking.getMovieShow().getMovie().getTitle());
            response.put("showDate",
                    booking.getMovieShow().getShowDate());
            response.put("startTime",
                    booking.getMovieShow().getStartTime());
            response.put("totalAmount", booking.getTotalAmount());
            response.put("status", booking.getStatus());
            response.put("qrFormat", "PNG");
            response.put("qrCodeBase64", qrBase64);

            return response;

        } catch (WriterException | IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not generate QR ticket");
        }
    }
}
