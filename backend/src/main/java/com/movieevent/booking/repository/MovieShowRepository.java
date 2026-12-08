
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.MovieShow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface MovieShowRepository extends JpaRepository<MovieShow, Long> {

    @Query("SELECT m FROM MovieShow m WHERE m.active = TRUE")
    List<MovieShow> findByActiveTrue();

    List<MovieShow> findByMovie_IdAndActiveTrue(Long movieId);

    List<MovieShow> findByAuditorium_IdAndShowDateAndActiveTrue(
            Long auditoriumId,
            LocalDate showDate
    );
    long countByActiveTrue();
}
