package com.movieevent.booking.repository;

import com.movieevent.booking.entity.AdvanceBookingAlert;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AdvanceBookingAlertRepository
        extends JpaRepository<AdvanceBookingAlert, Long> {

    List<AdvanceBookingAlert> findByCustomerMobileOrderByCreatedAtDesc(
            String customerMobile
    );

    Optional<AdvanceBookingAlert> findByCustomerMobileAndMovieId(
            String customerMobile,
            Long movieId
    );

    List<AdvanceBookingAlert> findByMovieIdAndActiveTrue(Long movieId);
}