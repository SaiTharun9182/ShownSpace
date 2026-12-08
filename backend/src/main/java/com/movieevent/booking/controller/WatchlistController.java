package com.movieevent.booking.controller;

import com.movieevent.booking.entity.Watchlist;
import com.movieevent.booking.service.WatchlistService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/watchlist")
public class WatchlistController {

    private final WatchlistService watchlistService;

    public WatchlistController(WatchlistService watchlistService) {
        this.watchlistService = watchlistService;
    }

    @PostMapping("/{mobile}/{movieId}")
    @ResponseStatus(HttpStatus.CREATED)
    public Watchlist add(
            @PathVariable String mobile,
            @PathVariable Long movieId) {
        return watchlistService.add(mobile, movieId);
    }

    @GetMapping("/{mobile}")
    public List<Watchlist> getByCustomer(
            @PathVariable String mobile) {
        return watchlistService.getByCustomer(mobile);
    }

    @DeleteMapping("/{mobile}/{movieId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(
            @PathVariable String mobile,
            @PathVariable Long movieId) {
        watchlistService.remove(mobile, movieId);
    }
}