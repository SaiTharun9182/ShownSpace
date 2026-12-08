
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Booking;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingReference(String bookingReference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT b
        FROM Booking b
        WHERE b.bookingReference = :bookingReference
        """)
    Optional<Booking> findByBookingReferenceForUpdate(
            @Param("bookingReference") String bookingReference);

    List<Booking> findByMobileNumberOrderByCreatedAtDesc(
            String mobileNumber);

    boolean existsByMovieShow_Id(Long showId);

    List<Booking> findAllByOrderByCreatedAtDesc();

    List<Booking> findByStatusIgnoreCaseOrderByCreatedAtDesc(
            String status);

    List<Booking> findByStatusIgnoreCaseAndReminderSentFalse(
            String status);

    List<Booking> findByStatusIgnoreCaseAndShowReminderSentFalse(
            String status);

    List<Booking> findByStatusIgnoreCaseAndIntervalStartReminderSentFalse(
            String status);

    List<Booking> findByStatusIgnoreCaseAndIntervalEndReminderSentFalse(
            String status);
}
