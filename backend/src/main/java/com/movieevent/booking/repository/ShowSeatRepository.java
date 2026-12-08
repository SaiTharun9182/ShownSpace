
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.ShowSeat;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ShowSeatRepository
        extends JpaRepository<ShowSeat, Long> {

    List<ShowSeat>
    findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(
            Long showId
    );
    List<ShowSeat> findByStatusAndHoldExpiresAtLessThanEqual(
            String status,
            LocalDateTime currentTime
    );

    Optional<ShowSeat> findByMovieShow_IdAndSeat_Id(
            Long showId,
            Long seatId
    );

    boolean existsByMovieShow_IdAndSeat_Id(
            Long showId,
            Long seatId
    );

    List<ShowSeat> findByMovieShow_IdAndStatus(
            Long showId,
            String status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT ss
        FROM ShowSeat ss
        JOIN FETCH ss.seat
        JOIN FETCH ss.movieShow
        WHERE ss.id = :showSeatId
        """)
    Optional<ShowSeat> findByIdForUpdate(
            @Param("showSeatId") Long showSeatId
    );
}
