package com.movieevent.booking.repository;

import com.movieevent.booking.entity.EventBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventBookingRepository
        extends JpaRepository<EventBooking, Long> {

    List<EventBooking> findByCustomerMobileOrderByBookedAtDesc(
            String customerMobile
    );

    List<EventBooking> findByEventIdOrderByBookedAtDesc(
            Long eventId
    );

    Optional<EventBooking> findByBookingReference(
            String bookingReference
    );

    Optional<EventBooking> findByQrToken(String qrToken);

    boolean existsByEventIdAndCustomerMobileAndStatus(
            Long eventId,
            String customerMobile,
            String status
    );
}