
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Auditorium;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditoriumRepository
        extends JpaRepository<Auditorium, Long> {

    List<Auditorium> findByTheatre_IdAndActiveTrue(Long theatreId);

    boolean existsByTheatre_IdAndNameIgnoreCase(
            Long theatreId, String name);
    long countByActiveTrue();
}
