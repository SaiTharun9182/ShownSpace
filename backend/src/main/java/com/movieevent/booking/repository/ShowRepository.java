
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.MovieShow;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShowRepository
        extends JpaRepository<MovieShow, Long> {
}
