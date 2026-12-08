
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.entity.BookingSeat;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.entity.Payment;
import com.movieevent.booking.entity.ShowSeat;
import com.movieevent.booking.entity.Theatre;

import com.movieevent.booking.repository.BookingRepository;
import com.movieevent.booking.repository.BookingSeatRepository;
import com.movieevent.booking.repository.PaymentRepository;
import com.movieevent.booking.repository.ShowSeatRepository;

import com.movieevent.booking.service.NotificationService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class PaymentService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final ShowSeatRepository showSeatRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;

    private static final Set<String> DEMO_PAYMENT_METHODS = Set.of(
            "UPI",
            "CREDIT_CARD",
            "DEBIT_CARD",
            "NET_BANKING",
            "DIGITAL_WALLET"
    );

    public PaymentService(
            BookingRepository bookingRepository,
            BookingSeatRepository bookingSeatRepository,
            ShowSeatRepository showSeatRepository,
            PaymentRepository paymentRepository,
            NotificationService notificationService) {

        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.showSeatRepository = showSeatRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public Map<String, Object> confirmDemoPayment(
            String bookingReference,
            String paymentMethod,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required");
        }

        if (paymentMethod == null
                || !DEMO_PAYMENT_METHODS.contains(
                        paymentMethod.trim().toUpperCase())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a supported demo payment method");
        }

        paymentMethod = paymentMethod.trim().toUpperCase();
        String mobileNumber = authentication.getName();

        Booking booking = bookingRepository
        		.findByBookingReferenceForUpdate(bookingReference)
                .filter(b -> b.getMobileNumber().equals(mobileNumber))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"));

        if (!"PENDING".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending bookings can be paid");
        }

        if (paymentRepository.existsByBooking_Id(booking.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A payment record already exists for this booking");
        }

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBooking_Id(booking.getId());

        if (bookingSeats.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking has no seats");
        }

        // Lock each seat and retain the exact locked entities.
        List<ShowSeat> lockedSeats = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (BookingSeat bookingSeat : bookingSeats) {

            Long showSeatId = bookingSeat.getShowSeat().getId();

            ShowSeat seat = showSeatRepository
                    .findByIdForUpdate(showSeatId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Show seat not found: " + showSeatId));

            if (!"HELD".equalsIgnoreCase(seat.getStatus())
                    || seat.getHeldByMobile() == null
                    || !seat.getHeldByMobile().equals(mobileNumber)
                    || seat.getHoldExpiresAt() == null
                    || !seat.getHoldExpiresAt().isAfter(now)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A seat hold is missing, expired, or belongs to another user");
            }

            lockedSeats.add(seat);
        }

        // Create the demo payment record.
        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setAmount(booking.getTotalAmount());
        payment.setPaymentMethod(paymentMethod);
        payment.setPaymentStatus("SUCCESS");
        payment.setTransactionReference(
                "DEMO-" + UUID.randomUUID()
                        .toString()
                        .replace("-", "")
                        .toUpperCase());
        payment.setPaymentTime(LocalDateTime.now());

        try {
            paymentRepository.saveAndFlush(payment);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A payment record already exists for this booking");
        }

        // Update the same seat entities that were locked and verified.
        for (ShowSeat seat : lockedSeats) {
            seat.setStatus("BOOKED");
            seat.setHeldByMobile(null);
            seat.setHoldExpiresAt(null);
        }

        showSeatRepository.saveAll(lockedSeats);

        // Confirm the booking.
        booking.setStatus("CONFIRMED");
        bookingRepository.save(booking);

        MovieShow show = booking.getMovieShow();
        Theatre theatre = show.getAuditorium().getTheatre();

        List<String> seatLabels = new ArrayList<>();

        for (ShowSeat seat : lockedSeats) {
            seatLabels.add(
                    seat.getSeat().getRowLabel()
                    + seat.getSeat().getSeatNumber());
        }

        StringBuilder location = new StringBuilder();
        location.append(theatre.getName());

        if (theatre.getAddress() != null
                && !theatre.getAddress().isBlank()) {
            location.append(", ").append(theatre.getAddress());
        }

        if (theatre.getArea() != null
                && !theatre.getArea().isBlank()) {
            location.append(", ").append(theatre.getArea());
        }

        if (theatre.getCity() != null
                && !theatre.getCity().isBlank()) {
            location.append(", ").append(theatre.getCity());
        }

        if (theatre.getPostalCode() != null
                && !theatre.getPostalCode().isBlank()) {
            location.append(" - ").append(theatre.getPostalCode());
        }

        String message =
                "Your booking " + booking.getBookingReference()
                + " is confirmed. "
                + "Movie: " + show.getMovie().getTitle()
                + ". Show date: " + show.getShowDate()
                + ". Show time: " + show.getStartTime()
                + ". Theatre: " + location
                + ". Auditorium: " + show.getAuditorium().getName()
                + ". Seats: " + String.join(", ", seatLabels)
                + ". Amount: ₹" + booking.getTotalAmount()
                + ". Demo payment method: " + paymentMethod
                + ". Please arrive 15-20 minutes early.";

        notificationService.createNotification(
                mobileNumber,
                "Booking Confirmed",
                message,
                "PAYMENT_SUCCESS"
        );

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Demo payment successful");
        response.put("bookingReference",
                booking.getBookingReference());
        response.put("paymentMethod", paymentMethod);
        response.put("totalAmount", booking.getTotalAmount());
        response.put("status", booking.getStatus());
        response.put("demoMode", true);
        response.put("paymentId", payment.getId());
        response.put("paymentStatus", payment.getPaymentStatus());
        response.put("transactionReference",
                payment.getTransactionReference());
        response.put("paymentTime", payment.getPaymentTime());

        return response;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPaymentHistory(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Login required");
        }

        String mobileNumber = authentication.getName();

        List<Payment> payments =
                paymentRepository
                        .findByBooking_MobileNumberOrderByPaymentTimeDesc(
                                mobileNumber);

        List<Map<String, Object>> history = new ArrayList<>();

        for (Payment payment : payments) {

            Map<String, Object> item = new HashMap<>();

            item.put("paymentId", payment.getId());
            item.put(
                    "bookingReference",
                    payment.getBooking().getBookingReference());
            item.put("amount", payment.getAmount());
            item.put("paymentMethod", payment.getPaymentMethod());
            item.put(
                    "paymentStatus",
                    payment.getPaymentStatus());
            item.put(
                    "transactionReference",
                    payment.getTransactionReference());
            item.put("paymentTime", payment.getPaymentTime());

            history.add(item);
        }

        return history;
    }
}
