package com.movieevent.booking.service;

import com.movieevent.booking.entity.AdvanceBookingAlert;
import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.repository.AdvanceBookingAlertRepository;
import com.movieevent.booking.repository.MovieRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AdvanceBookingAlertService {

    private final AdvanceBookingAlertRepository alertRepository;
    private final MovieRepository movieRepository;

    public AdvanceBookingAlertService(
            AdvanceBookingAlertRepository alertRepository,
            MovieRepository movieRepository) {
        this.alertRepository = alertRepository;
        this.movieRepository = movieRepository;
    }

    @Transactional
    public AdvanceBookingAlert subscribe(String mobile, Long movieId) {
        if (mobile == null || mobile.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer mobile is required"
            );
        }

        if (!movieRepository.existsById(movieId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Movie not found"
            );
        }

        return alertRepository
                .findByCustomerMobileAndMovieId(mobile.trim(), movieId)
                .map(existing -> {
                    if (existing.isActive()) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Alert already exists"
                        );
                    }

                    existing.setActive(true);
                    existing.setNotifiedAt(null);
                    return alertRepository.save(existing);
                })
                .orElseGet(() -> {
                    AdvanceBookingAlert alert =
                            new AdvanceBookingAlert();
                    alert.setCustomerMobile(mobile.trim());
                    alert.setMovieId(movieId);
                    alert.setActive(true);
                    return alertRepository.save(alert);
                });
    }

    public List<AdvanceBookingAlert> getByCustomer(String mobile) {
        return alertRepository
                .findByCustomerMobileOrderByCreatedAtDesc(mobile);
    }

    @Transactional
    public void unsubscribe(String mobile, Long movieId) {
        AdvanceBookingAlert alert = alertRepository
                .findByCustomerMobileAndMovieId(mobile, movieId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Advance-booking alert not found"
                ));

        alert.setActive(false);
        alertRepository.save(alert);
    }

    /*
     * Called when advance booking opens for a movie.
     * This records which alerts have been processed.
     * Actual SMS/email delivery must be connected separately.
     */
    @Transactional
    public List<AdvanceBookingAlert> markAlertsNotified(Long movieId) {
        if (!movieRepository.existsById(movieId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Movie not found"
            );
        }

        List<AdvanceBookingAlert> alerts =
                alertRepository.findByMovieIdAndActiveTrue(movieId);

        for (AdvanceBookingAlert alert : alerts) {
            alert.setNotifiedAt(LocalDateTime.now());
            alert.setActive(false);
        }

        return alertRepository.saveAll(alerts);
    }
}