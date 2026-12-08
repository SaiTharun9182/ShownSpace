
package com.movieevent.booking.service;

import com.movieevent.booking.dto.MovieShowRequest;
import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.MovieRepository;
import com.movieevent.booking.repository.MovieShowRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class MovieShowService {

    private final MovieShowRepository movieShowRepository;
    private final MovieRepository movieRepository;
    private final AuditoriumRepository auditoriumRepository;

    public MovieShowService(
            MovieShowRepository movieShowRepository,
            MovieRepository movieRepository,
            AuditoriumRepository auditoriumRepository) {

        this.movieShowRepository = movieShowRepository;
        this.movieRepository = movieRepository;
        this.auditoriumRepository = auditoriumRepository;
    }

    @Transactional
    public MovieShow createShow(MovieShowRequest request) {

        if (request.getMovieId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Movie ID is required");
        }

        if (request.getAuditoriumId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Auditorium ID is required");
        }

        if (request.getShowDate() == null
                || request.getStartTime() == null
                || request.getEndTime() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Show date, start time and end time are required");
        }

        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End time must be after start time");
        }

        if (request.getShowDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Show date cannot be in the past");
        }

        if (request.getTicketPrice() == null
                || request.getTicketPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket price must be greater than zero");
        }

        Movie movie = movieRepository.findById(request.getMovieId())
                .filter(Movie::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active movie not found"));

        Auditorium auditorium =
                auditoriumRepository.findById(request.getAuditoriumId())
                        .filter(Auditorium::isActive)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Active auditorium not found"));

        List<MovieShow> existingShows =
                movieShowRepository
                        .findByAuditorium_IdAndShowDateAndActiveTrue(
                                auditorium.getId(),
                                request.getShowDate());

        boolean overlaps = existingShows.stream().anyMatch(existing ->
                request.getStartTime().isBefore(existing.getEndTime())
                && request.getEndTime().isAfter(existing.getStartTime())
        );

        if (overlaps) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This show overlaps with another show in the auditorium");
        }

        MovieShow show = new MovieShow();
        show.setMovie(movie);
        show.setAuditorium(auditorium);
        show.setShowDate(request.getShowDate());
        show.setStartTime(request.getStartTime());
        show.setEndTime(request.getEndTime());
        show.setTicketPrice(request.getTicketPrice());
        show.setActive(true);

        return movieShowRepository.save(show);
    }

    public List<MovieShow> getAllActiveShows() {
        return movieShowRepository.findByActiveTrue();
    }

    public List<MovieShow> getShowsByMovie(Long movieId) {

        movieRepository.findById(movieId)
                .filter(Movie::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active movie not found"));

        return movieShowRepository.findByMovie_IdAndActiveTrue(movieId);
    }

    public List<MovieShow> getShowsByAuditoriumAndDate(
            Long auditoriumId, LocalDate showDate) {

        if (showDate == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Show date is required");
        }

        Auditorium auditorium = auditoriumRepository.findById(auditoriumId)
                .filter(Auditorium::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active auditorium not found"));

        return movieShowRepository
                .findByAuditorium_IdAndShowDateAndActiveTrue(
                        auditorium.getId(), showDate);
    }
    

@Transactional
public MovieShow updateIntervalTimes(
        Long showId,
        java.time.LocalTime intervalStartTime,
        java.time.LocalTime intervalEndTime) {

    MovieShow show = movieShowRepository.findById(showId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Movie show not found"));

    if (!show.isActive()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Movie show is not active");
    }

    if (intervalStartTime == null || intervalEndTime == null) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Interval start and end times are required");
    }

    if (!intervalEndTime.isAfter(intervalStartTime)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Interval end time must be after interval start time");
    }

    if (!intervalStartTime.isAfter(show.getStartTime())
            || !intervalEndTime.isBefore(show.getEndTime())) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Interval must be entirely within the show time");
    }

    show.setIntervalStartTime(intervalStartTime);
    show.setIntervalEndTime(intervalEndTime);

    return movieShowRepository.save(show);
}

}
