
package com.movieevent.booking.service;

import com.movieevent.booking.dto.MovieRequest;
import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.repository.MovieRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminMovieService {

    private final MovieRepository movieRepository;

    public AdminMovieService(MovieRepository movieRepository) {
        this.movieRepository = movieRepository;
    }

    public List<Movie> getAllMovies() {
        return movieRepository.findAll();
    }

    public Movie getMovieById(Long id) {
        return movieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Movie not found"));
    }

    @Transactional
    public Movie createMovie(MovieRequest request) {
        validate(request);

        Movie movie = new Movie();
        copyRequestToMovie(request, movie);
        movie.setActive(true);

        return movieRepository.save(movie);
    }

    @Transactional
    public Movie updateMovie(Long id, MovieRequest request) {
        validate(request);

        Movie movie = getMovieById(id);
        copyRequestToMovie(request, movie);

        return movieRepository.save(movie);
    }

    @Transactional
    public Movie deactivateMovie(Long id) {
        Movie movie = getMovieById(id);

        if (!movie.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Movie is already inactive");
        }

        movie.setActive(false);
        return movieRepository.save(movie);
    }

    private void validate(MovieRequest request) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Request body is required");
        }

        if (request.title() == null || request.title().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Movie title is required");
        }

        if (request.title().trim().length() > 150) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Movie title cannot exceed 150 characters");
        }

        if (request.durationMinutes() == null
                || request.durationMinutes() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duration must be greater than zero");
        }

        if (request.description() != null
                && request.description().length() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Description cannot exceed 1000 characters");
        }

        if (request.genre() != null && request.genre().length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Genre is too long");
        }

        if (request.language() != null
                && request.language().length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Language is too long");
        }

        if (request.certificate() != null
                && request.certificate().length() > 20) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Certificate is too long");
        }

        if (request.posterUrl() != null
                && request.posterUrl().length() > 500) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Poster URL is too long");
        }
    }

    private void copyRequestToMovie(
            MovieRequest request, Movie movie) {

        movie.setTitle(request.title().trim());
        movie.setDescription(request.description());
        movie.setGenre(request.genre());
        movie.setLanguage(request.language());
        movie.setDurationMinutes(request.durationMinutes());
        movie.setReleaseDate(request.releaseDate());
        movie.setCertificate(request.certificate());
        movie.setPosterUrl(request.posterUrl());
    }
}
