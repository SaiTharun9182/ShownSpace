package com.movieevent.booking.service;

import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.entity.Watchlist;
import com.movieevent.booking.repository.MovieRepository;
import com.movieevent.booking.repository.WatchlistRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class WatchlistService {

    private final WatchlistRepository watchlistRepository;
    private final MovieRepository movieRepository;

    public WatchlistService(
            WatchlistRepository watchlistRepository,
            MovieRepository movieRepository) {
        this.watchlistRepository = watchlistRepository;
        this.movieRepository = movieRepository;
    }

    @Transactional
    public Watchlist add(String mobile, Long movieId) {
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

        if (watchlistRepository.existsByCustomerMobileAndMovieId(
                mobile, movieId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Movie is already in the watchlist"
            );
        }

        Watchlist item = new Watchlist();
        item.setCustomerMobile(mobile.trim());
        item.setMovieId(movieId);

        return watchlistRepository.save(item);
    }

    public List<Watchlist> getByCustomer(String mobile) {
        return watchlistRepository
                .findByCustomerMobileOrderByAddedAtDesc(mobile);
    }

    @Transactional
    public void remove(String mobile, Long movieId) {
        Watchlist item = watchlistRepository
                .findByCustomerMobileAndMovieId(mobile, movieId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Movie was not found in the watchlist"
                ));

        watchlistRepository.delete(item);
    }
}