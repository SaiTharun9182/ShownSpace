
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Seat;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(
            Long auditoriumId
    );

    boolean existsByAuditorium_IdAndRowLabelIgnoreCaseAndSeatNumber(
            Long auditoriumId,
            String rowLabel,
            Integer seatNumber
    );
}
