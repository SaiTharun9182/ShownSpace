
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Movie;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MovieRepository extends JpaRepository<Movie, Long> {

    List<Movie> findByActiveTrue();
    long countByActiveTrue();
}
