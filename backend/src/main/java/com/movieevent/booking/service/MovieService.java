
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.repository.MovieRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class MovieService {

    private final MovieRepository movieRepository;

    public MovieService(MovieRepository movieRepository) {
        this.movieRepository = movieRepository;
    }

    public Movie addMovie(Movie movie) {
        movie.setId(null);
        return movieRepository.save(movie);
    }

    public List<Movie> getAllMovies() {
        return movieRepository.findByActiveTrue();
    }

    public Movie getMovieById(Long id) {
        Movie movie = movieRepository.findById(id)
                .filter(Movie::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Movie not found"));

        return movie;
    }

    public Movie updateMovie(Long id, Movie updatedMovie) {
        Movie movie = getMovieById(id);

        movie.setTitle(updatedMovie.getTitle());
        movie.setDescription(updatedMovie.getDescription());
        movie.setGenre(updatedMovie.getGenre());
        movie.setLanguage(updatedMovie.getLanguage());
        movie.setDurationMinutes(updatedMovie.getDurationMinutes());
        movie.setReleaseDate(updatedMovie.getReleaseDate());
        movie.setCertificate(updatedMovie.getCertificate());
        movie.setPosterUrl(updatedMovie.getPosterUrl());

        return movieRepository.save(movie);
    }

    public void deleteMovie(Long id) {
        Movie movie = getMovieById(id);
        movie.setActive(false);
        movieRepository.save(movie);
    }
}
