
package com.movieevent.booking.service;

import com.movieevent.booking.dto.CreateBookingRequest;
import com.movieevent.booking.entity.Payment;
import com.movieevent.booking.repository.PaymentRepository;
import com.movieevent.booking.entity.Payment;
import com.movieevent.booking.repository.PaymentRepository;
import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.entity.BookingSeat;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.entity.ShowSeat;
import com.movieevent.booking.repository.BookingRepository;
import com.movieevent.booking.repository.BookingSeatRepository;
import com.movieevent.booking.repository.MovieShowRepository;
import com.movieevent.booking.repository.ShowSeatRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final MovieShowRepository movieShowRepository;
    private final ShowSeatRepository showSeatRepository;
    private final NotificationService notificationService;
    private final PaymentRepository paymentRepository;

    public BookingService(
            BookingRepository bookingRepository,
            BookingSeatRepository bookingSeatRepository,
            MovieShowRepository movieShowRepository,
            ShowSeatRepository showSeatRepository,
            NotificationService notificationService,
            PaymentRepository paymentRepository) {

        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.movieShowRepository = movieShowRepository;
        this.showSeatRepository = showSeatRepository;
        this.notificationService = notificationService;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public Map<String, Object> createBooking(
            CreateBookingRequest request,
            Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Login required");
        }

        if (request.getShowId() == null
                || request.getShowSeatIds() == null
                || request.getShowSeatIds().isEmpty()
                || request.getShowSeatIds().size() > 10) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select between 1 and 10 seats and provide a show ID");
        }

        List<Long> requestedIds = request.getShowSeatIds();
        Set<Long> uniqueIds = new HashSet<>(requestedIds);

        if (uniqueIds.size() != requestedIds.size()
                || uniqueIds.contains(null)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seat IDs must be unique and valid");
        }

        String mobileNumber = authentication.getName();

        MovieShow show = movieShowRepository.findById(request.getShowId())
                .filter(MovieShow::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active show not found"));

        LocalDateTime now = LocalDateTime.now();
        List<ShowSeat> selectedSeats = new ArrayList<>();

        for (Long showSeatId : requestedIds) {

            ShowSeat showSeat = showSeatRepository
                    .findByIdForUpdate(showSeatId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Show seat not found: " + showSeatId));

            if (!showSeat.getMovieShow().getId().equals(show.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "A selected seat does not belong to this show");
            }

            if (!"HELD".equals(showSeat.getStatus())
                    || showSeat.getHeldByMobile() == null
                    || !showSeat.getHeldByMobile().equals(mobileNumber)
                    || showSeat.getHoldExpiresAt() == null
                    || !showSeat.getHoldExpiresAt().isAfter(now)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A seat hold is missing, expired, or belongs to another user");
            }

            selectedSeats.add(showSeat);
        }

        BigDecimal totalAmount = show.getTicketPrice()
                .multiply(BigDecimal.valueOf(selectedSeats.size()));

        Booking booking = new Booking();
        booking.setBookingReference(
                "BK-" + UUID.randomUUID().toString()
                        .replace("-", "").substring(0, 12).toUpperCase());
        booking.setMobileNumber(mobileNumber);
        booking.setMovieShow(show);
        booking.setTotalSeats(selectedSeats.size());
        booking.setTotalAmount(totalAmount);
        booking.setStatus("PENDING");

        Booking savedBooking = bookingRepository.save(booking);

        List<BookingSeat> bookingSeats = new ArrayList<>();

        for (ShowSeat showSeat : selectedSeats) {
            BookingSeat bookingSeat = new BookingSeat();
            bookingSeat.setBooking(savedBooking);
            bookingSeat.setShowSeat(showSeat);
            bookingSeats.add(bookingSeat);
        }

        bookingSeatRepository.saveAll(bookingSeats);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Booking created successfully");
        response.put("bookingId", savedBooking.getId());
        response.put("bookingReference", savedBooking.getBookingReference());
        response.put("showId", show.getId());
        response.put("mobileNumber", mobileNumber);
        response.put("totalSeats", selectedSeats.size());
        response.put("totalAmount", totalAmount);
        response.put("status", savedBooking.getStatus());
        response.put("createdAt", savedBooking.getCreatedAt());
        response.put(
        	    "cancellationAllowed",
        	    isCancellationAllowedForBooking(savedBooking)
        	);

        return response;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyBookings(
            Authentication authentication) {

        requireAuthentication(authentication);

        String mobileNumber = authentication.getName();

        List<Booking> bookings =
                bookingRepository.findByMobileNumberOrderByCreatedAtDesc(
                        mobileNumber);

        List<Map<String, Object>> results = new ArrayList<>();

        for (Booking booking : bookings) {

            Map<String, Object> item = new HashMap<>();

            item.put("bookingId", booking.getId());
            item.put("bookingReference", booking.getBookingReference());
            item.put("movieTitle", booking.getMovieShow()
                    .getMovie().getTitle());
            item.put("showDate", booking.getMovieShow().getShowDate());
            item.put("startTime", booking.getMovieShow().getStartTime());
            // extra fields used by the side-panel Auditorium Status time bar
            item.put("showId", booking.getMovieShow().getId());
            item.put("durationMinutes", booking.getMovieShow().getMovie().getDurationMinutes());
            if (booking.getMovieShow().getAuditorium() != null) {
                item.put("screenName", booking.getMovieShow().getAuditorium().getName());
                if (booking.getMovieShow().getAuditorium().getTheatre() != null) {
                    var theatre = booking.getMovieShow().getAuditorium().getTheatre();
                    item.put("theatreName", theatre.getName());
                    item.put("theatreId", theatre.getId());
                    item.put("theatreCity", theatre.getCity());
                    item.put("theatreAddress", theatre.getAddress());
                    item.put("theatreLatitude", theatre.getLatitude());
                    item.put("theatreLongitude", theatre.getLongitude());
                }
            }
            item.put("totalSeats", booking.getTotalSeats());
            item.put("totalAmount", booking.getTotalAmount());
            item.put("status", booking.getStatus());
            item.put("createdAt", booking.getCreatedAt());
            item.put("cancellationAllowed",
                    isCancellationAllowedForBooking(booking));

            List<BookingSeat> bookingSeats =
                    bookingSeatRepository.findByBooking_Id(booking.getId());

            List<String> seatLabels = new ArrayList<>();

            for (BookingSeat bookingSeat : bookingSeats) {
                ShowSeat showSeat = bookingSeat.getShowSeat();

                seatLabels.add(
                        showSeat.getSeat().getRowLabel()
                        + showSeat.getSeat().getSeatNumber());
            }

            item.put("seats", seatLabels);
            results.add(item);
        }

        return results;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getBookingByReference(
            String bookingReference,
            Authentication authentication) {

        requireAuthentication(authentication);

        String mobileNumber = authentication.getName();

        Booking booking = bookingRepository
                .findByBookingReference(bookingReference)
                .filter(item -> item.getMobileNumber().equals(mobileNumber))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        MovieShow show = booking.getMovieShow();

        Map<String, Object> response = new HashMap<>();
        response.put("bookingId", booking.getId());
        response.put("bookingReference", booking.getBookingReference());
        response.put("movieTitle", show.getMovie().getTitle());
        response.put("showDate", show.getShowDate());
        response.put("startTime", show.getStartTime());
        response.put("endTime", show.getEndTime());
        response.put("totalSeats", booking.getTotalSeats());
        response.put("totalAmount", booking.getTotalAmount());
        response.put("status", booking.getStatus());
        response.put("createdAt", booking.getCreatedAt());
        response.put("cancellationAllowed",
                isCancellationAllowedForBooking(booking));

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBooking_Id(booking.getId());

        List<String> seats = new ArrayList<>();

        for (BookingSeat bookingSeat : bookingSeats) {
            ShowSeat showSeat = bookingSeat.getShowSeat();

            seats.add(
                    showSeat.getSeat().getRowLabel()
                    + showSeat.getSeat().getSeatNumber());
        }

        response.put("seats", seats);

        return response;
    }

    @Transactional
    public Map<String, Object> cancelBooking(
            String bookingReference,
            Authentication authentication) {

        requireAuthentication(authentication);

        String mobileNumber = authentication.getName();

        Booking booking = bookingRepository
                .findByBookingReference(bookingReference)
                .filter(item -> item.getMobileNumber().equals(mobileNumber))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));

        if ("CANCELLED".equals(booking.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Booking is already cancelled");
        }

        boolean pending = "PENDING".equals(booking.getStatus());
        boolean confirmed = "CONFIRMED".equals(booking.getStatus());

        if (!pending && !confirmed) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This booking cannot be cancelled in its current status");
        }


if (!isCancellationAllowedForBooking(booking)) {
    throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Cancellation is not allowed by the theatre policy "
            + "or the cancellation deadline has passed");
}


        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBooking_Id(booking.getId());

        if (bookingSeats.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No seats are associated with this booking");
        }

        List<String> releasedSeats = new ArrayList<>();

        for (BookingSeat bookingSeat : bookingSeats) {
            ShowSeat showSeat = bookingSeat.getShowSeat();

            showSeat.setStatus("AVAILABLE");
            showSeat.setHeldByMobile(null);
            showSeat.setHoldExpiresAt(null);

            releasedSeats.add(
                    showSeat.getSeat().getRowLabel()
                    + showSeat.getSeat().getSeatNumber());
        }

        showSeatRepository.saveAll(
                bookingSeats.stream()
                        .map(BookingSeat::getShowSeat)
                        .toList());

        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Booking cancelled successfully");
        response.put("bookingReference", booking.getBookingReference());
        response.put("status", booking.getStatus());
        response.put("releasedSeats", releasedSeats);


if (confirmed) {

    Payment payment = paymentRepository
            .findByBooking_Id(booking.getId())
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment record not found for this booking"));

    if ("SIMULATED".equals(payment.getRefundStatus())
            || "SUCCESS".equals(payment.getRefundStatus())) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A refund has already been recorded for this payment");
    }

    String refundReference = "DEMO-REFUND-"
            + UUID.randomUUID().toString()
                    .replace("-", "")
                    .substring(0, 12)
                    .toUpperCase();

    payment.setRefundStatus("SIMULATED");
    payment.setRefundReference(refundReference);
    payment.setRefundAmount(payment.getAmount());
    payment.setRefundTime(LocalDateTime.now());

    paymentRepository.save(payment);

    response.put("refundStatus", payment.getRefundStatus());
    response.put("refundAmount", payment.getRefundAmount());
    response.put("refundReference", payment.getRefundReference());
    response.put("refundMessage",
            "Demo refund recorded. No real money was transferred.");

    notificationService.createNotification(
            mobileNumber,
            "Booking Cancelled",
            "Your confirmed booking "
                    + booking.getBookingReference()
                    + " has been cancelled. A demo refund of "
                    + payment.getRefundAmount()
                    + " has been recorded.",
            "BOOKING_CANCELLED");

} else {

    response.put("refundStatus", "NOT_APPLICABLE");
    response.put("refundAmount", BigDecimal.ZERO);

    notificationService.createNotification(
            mobileNumber,
            "Booking Cancelled",
            "Your pending booking "
                    + booking.getBookingReference()
                    + " has been cancelled. The held seats have been released.",
            "BOOKING_CANCELLED");
}

        return response;
    }


private boolean isCancellationAllowedForBooking(Booking booking) {

    String status = booking.getStatus();

    // Only pending or confirmed bookings can be considered.
    if (!"PENDING".equals(status)
            && !"CONFIRMED".equals(status)) {
        return false;
    }

    MovieShow show = booking.getMovieShow();

    // Respect the theatre's cancellation setting.
    if (!show.getAuditorium()
            .getTheatre()
            .isCancellationAllowed()) {
        return false;
    }

    LocalDateTime now = LocalDateTime.now();

    // Use the actual movie start time as the deadline.
    LocalDateTime showStartTime =
            LocalDateTime.of(
                    show.getShowDate(),
                    show.getStartTime()
            );

    // Cancellation is unavailable once the show starts.
    if (!now.isBefore(showStartTime)) {
        return false;
    }

    // Calculate how long before the show the booking was created.
    LocalDateTime bookingTime = booking.getCreatedAt();

    if (bookingTime == null) {
        return false;
    }

    long hoursBeforeShow = java.time.Duration.between(
            bookingTime,
            showStartTime
    ).toHours();

    // Bookings made 1–6 hours before showtime are not cancellable.
    if (hoursBeforeShow >= 1 && hoursBeforeShow <= 6) {
        return false;
    }

    // Bookings made 1–4 days before showtime may be cancelled
    // until the show starts.
    if (hoursBeforeShow >= 24 && hoursBeforeShow <= 96) {
        return true;
    }

    // Preserve the existing behaviour for other booking windows.
    return false;
}
    private void requireAuthentication(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Login required");
        }
    }
}
