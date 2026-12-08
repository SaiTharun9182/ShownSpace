
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.IntervalSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IntervalScheduleRepository
        extends JpaRepository<IntervalSchedule, Long> {

    Optional<IntervalSchedule> findByShowId(Long showId);
}
