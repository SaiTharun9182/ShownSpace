
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.repository.BookingSeatRepository;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.entity.Seat;
import com.movieevent.booking.entity.ShowSeat;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.MovieShowRepository;
import com.movieevent.booking.repository.SeatRepository;
import com.movieevent.booking.repository.ShowSeatRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.movieevent.booking.dto.HoldSeatsRequest;
import org.springframework.security.core.Authentication;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;

@Service
public class ShowSeatService {

    private final ShowSeatRepository showSeatRepository;
    private final MovieShowRepository movieShowRepository;
    private final SeatRepository seatRepository;
    private final AuditoriumRepository auditoriumRepository;
    private final BookingSeatRepository bookingSeatRepository;

    public ShowSeatService(
            ShowSeatRepository showSeatRepository,
            MovieShowRepository movieShowRepository,
            SeatRepository seatRepository,
            AuditoriumRepository auditoriumRepository, BookingSeatRepository bookingSeatRepository) {
        this.showSeatRepository = showSeatRepository;
        this.movieShowRepository = movieShowRepository;
        this.seatRepository = seatRepository;
        this.auditoriumRepository = auditoriumRepository;
        this.bookingSeatRepository = bookingSeatRepository;
    }

    @Transactional
    public Map<String, Object> initializeSeatsForShow(Long showId) {

        MovieShow show = movieShowRepository.findById(showId)
                .filter(MovieShow::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active movie show not found"));

        Long auditoriumId = show.getAuditorium().getId();

        auditoriumRepository.findById(auditoriumId)
                .filter(Auditorium::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active auditorium not found"));

        List<Seat> seats = seatRepository
                .findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
                        auditoriumId);

        if (seats.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No active seats exist in this auditorium");
        }

        int created = 0;

        for (Seat seat : seats) {
            boolean alreadyExists = showSeatRepository
                    .existsByMovieShow_IdAndSeat_Id(showId, seat.getId());

            if (alreadyExists) {
                continue;
            }

            ShowSeat showSeat = new ShowSeat();
            showSeat.setMovieShow(show);
            showSeat.setSeat(seat);
            showSeat.setStatus("AVAILABLE");

            showSeatRepository.save(showSeat);
            created++;
        }

        long total = showSeatRepository
                .findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(
                        showId)
                .size();

        Map<String, Object> response = new HashMap<>();
        response.put("message", created > 0
                ? "Show seats initialized successfully"
                : "Show seats were already initialized");
        response.put("showId", showId);
        response.put("createdSeats", created);
        response.put("totalShowSeats", total);

        return response;
    }
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getSeatsByStatus(
            Long showId, String status) {

        movieShowRepository.findById(showId)
                .filter(MovieShow::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active movie show not found"));

        List<ShowSeat> showSeats =
                showSeatRepository.findByMovieShow_IdAndStatus(
                        showId, status.toUpperCase());

        return showSeats.stream().map(showSeat -> {
            Map<String, Object> item = new HashMap<>();

            item.put("showSeatId", showSeat.getId());
            item.put("seatId", showSeat.getSeat().getId());
            item.put("rowLabel", showSeat.getSeat().getRowLabel());
            item.put("seatNumber", showSeat.getSeat().getSeatNumber());
            item.put("category", showSeat.getSeat().getCategory());
            item.put("status", showSeat.getStatus());

            return item;
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getSeatsForShow(Long showId) {

        movieShowRepository.findById(showId)
                .filter(MovieShow::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active movie show not found"));

        List<ShowSeat> showSeats = showSeatRepository
                .findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(
                        showId);

        return showSeats.stream().map(showSeat -> {
            Map<String, Object> item = new HashMap<>();

            item.put("showSeatId", showSeat.getId());
            item.put("showId", showId);
            item.put("seatId", showSeat.getSeat().getId());
            item.put("rowLabel", showSeat.getSeat().getRowLabel());
            item.put("seatNumber", showSeat.getSeat().getSeatNumber());
            item.put("category", showSeat.getSeat().getCategory());
            item.put("status", showSeat.getStatus());

            return item;
        }).toList();
    }

@Transactional
public Map<String, Object> holdSeats(
        Long showId,
        HoldSeatsRequest request,
        Authentication authentication) {

    if (authentication == null
            || authentication.getName() == null) {
        throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Login is required");
    }

    if (request.getShowSeatIds() == null
            || request.getShowSeatIds().isEmpty()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Select at least one seat");
    }

    if (request.getShowSeatIds().size() > 10) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "You can select a maximum of 10 seats");
    }

    Set<Long> uniqueIds = new HashSet<>(request.getShowSeatIds());

    if (uniqueIds.size() != request.getShowSeatIds().size()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Duplicate seat IDs are not allowed");
    }

    movieShowRepository.findById(showId)
            .filter(MovieShow::isActive)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Active movie show not found"));

    String mobileNumber = authentication.getName();
    LocalDateTime now = LocalDateTime.now();
    LocalDateTime expiresAt = now.plusMinutes(5);

    // Lock seats in sorted order to reduce deadlock risk.
    List<Long> sortedIds = new ArrayList<>(uniqueIds);
    sortedIds.sort(Long::compareTo);

    List<ShowSeat> selectedSeats = new ArrayList<>();

    for (Long showSeatId : sortedIds) {
        ShowSeat showSeat = showSeatRepository
                .findByIdForUpdate(showSeatId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Show seat not found: " + showSeatId));

        if (!showSeat.getMovieShow().getId().equals(showId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seat does not belong to the requested show");
        }

        String status = showSeat.getStatus();

        if ("BOOKED".equalsIgnoreCase(status)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seat " + showSeatId + " is already booked");
        }

        if ("HELD".equalsIgnoreCase(status)) {
            LocalDateTime currentExpiry = showSeat.getHoldExpiresAt();

            boolean holdIsActive = currentExpiry != null
                    && currentExpiry.isAfter(now);

            boolean heldByAnotherCustomer =
                    !mobileNumber.equals(showSeat.getHeldByMobile());

            if (holdIsActive && heldByAnotherCustomer) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Seat " + showSeatId
                                + " is temporarily held by another customer");
            }
        } else if (!"AVAILABLE".equalsIgnoreCase(status)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seat " + showSeatId + " is not available");
        }

        selectedSeats.add(showSeat);
    }

    for (ShowSeat showSeat : selectedSeats) {
        showSeat.setStatus("HELD");
        showSeat.setHeldByMobile(mobileNumber);
        showSeat.setHoldExpiresAt(expiresAt);
    }

    showSeatRepository.saveAll(selectedSeats);

    Map<String, Object> response = new HashMap<>();
    response.put("message", "Seats held successfully");
    response.put("showId", showId);
    response.put("heldSeats", selectedSeats.size());
    response.put("showSeatIds", sortedIds);
    response.put("holdExpiresAt", expiresAt);

    return response;
}


@Transactional
public Map<String, Object> releaseExpiredHolds() {

    LocalDateTime now = LocalDateTime.now();

    List<ShowSeat> expiredSeats =
            showSeatRepository.findByStatusAndHoldExpiresAtLessThanEqual(
                    "HELD", now);

    int releasedCount = 0;
    int skippedCount = 0;

    for (ShowSeat showSeat : expiredSeats) {

        if (!"HELD".equals(showSeat.getStatus())
                || showSeat.getHoldExpiresAt() == null
                || showSeat.getHoldExpiresAt().isAfter(now)) {
            continue;
        }

        boolean hasPendingBooking =
                bookingSeatRepository
                        .existsByShowSeat_IdAndBooking_Status(
                                showSeat.getId(), "PENDING");

        if (hasPendingBooking) {
            skippedCount++;
            continue;
        }

        showSeat.setStatus("AVAILABLE");
        showSeat.setHeldByMobile(null);
        showSeat.setHoldExpiresAt(null);

        releasedCount++;
    }

    showSeatRepository.saveAll(expiredSeats);

    Map<String, Object> response = new HashMap<>();
    response.put("message", "Expired seat holds processed");
    response.put("releasedSeats", releasedCount);
    response.put("skippedPendingBookings", skippedCount);

    return response;
}



}
