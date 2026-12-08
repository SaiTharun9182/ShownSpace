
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
import com.movieevent.booking.repository.BookingRepository;
@Service
public class AdminMovieShowService {

    private final MovieShowRepository movieShowRepository;
    private final MovieRepository movieRepository;
    private final AuditoriumRepository auditoriumRepository;
    private final BookingRepository bookingRepository;

    public AdminMovieShowService(
            MovieShowRepository movieShowRepository,
            MovieRepository movieRepository,
            AuditoriumRepository auditoriumRepository,
            BookingRepository bookingRepository) {

        this.movieShowRepository = movieShowRepository;
        this.movieRepository = movieRepository;
        this.auditoriumRepository = auditoriumRepository;
        this.bookingRepository = bookingRepository;
    }

    public List<MovieShow> getAllShows() {
        return movieShowRepository.findAll();
    }

    public MovieShow getShowById(Long id) {
        return movieShowRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Movie show not found"));
    }

@Transactional
public MovieShow createShow(MovieShowRequest request) {

    validateRequest(request);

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

    boolean overlaps = existingShows.stream()
            .anyMatch(existing ->
                    request.getStartTime().isBefore(existing.getEndTime())
                    && request.getEndTime().isAfter(existing.getStartTime()));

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


    @Transactional
    public MovieShow updateShow(Long id, MovieShowRequest request) {

        MovieShow show = getShowById(id);

        if (!show.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Cannot update an inactive show");
        }

        validateRequest(request);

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

        boolean overlaps = existingShows.stream()
                .filter(existing -> !existing.getId().equals(id))
                .anyMatch(existing ->
                        request.getStartTime().isBefore(existing.getEndTime())
                        && request.getEndTime().isAfter(existing.getStartTime())
                );

        if (overlaps) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This show overlaps with another show in the auditorium");
        }

        show.setMovie(movie);
        show.setAuditorium(auditorium);
        show.setShowDate(request.getShowDate());
        show.setStartTime(request.getStartTime());
        show.setEndTime(request.getEndTime());
        show.setTicketPrice(request.getTicketPrice());

        return movieShowRepository.save(show);
    }

    @Transactional
    public MovieShow deactivateShow(Long id) {

        MovieShow show = getShowById(id);

        if (!show.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Show is already inactive");
        }

        if (bookingRepository.existsByMovieShow_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot deactivate this show because booking records exist");
        }

        show.setActive(false);

        return movieShowRepository.save(show);
    }
    private void validateRequest(MovieShowRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Request body is required");
        }

        if (request.getMovieId() == null
                || request.getAuditoriumId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Movie ID and auditorium ID are required");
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
                || request.getTicketPrice()
                          .compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket price must be greater than zero");
        }
    }
}
