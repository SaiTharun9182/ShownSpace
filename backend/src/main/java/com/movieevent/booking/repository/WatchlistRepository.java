package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Watchlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WatchlistRepository
        extends JpaRepository<Watchlist, Long> {

    List<Watchlist> findByCustomerMobileOrderByAddedAtDesc(
            String customerMobile
    );

    Optional<Watchlist> findByCustomerMobileAndMovieId(
            String customerMobile,
            Long movieId
    );

    boolean existsByCustomerMobileAndMovieId(
            String customerMobile,
            Long movieId
    );

    void deleteByCustomerMobileAndMovieId(
            String customerMobile,
            Long movieId
    );
}