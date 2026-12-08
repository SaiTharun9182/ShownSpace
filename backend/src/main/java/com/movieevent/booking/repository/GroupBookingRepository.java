package com.movieevent.booking.repository;

import com.movieevent.booking.entity.GroupBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GroupBookingRepository
        extends JpaRepository<GroupBooking, Long> {

    List<GroupBooking> findByCustomerMobileOrderByCreatedAtDesc(
            String customerMobile
    );

    Optional<GroupBooking> findByRequestReference(
            String requestReference
    );
}