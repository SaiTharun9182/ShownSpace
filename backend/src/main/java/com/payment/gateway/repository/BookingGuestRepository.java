package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.BookingGuest;

public interface BookingGuestRepository extends JpaRepository<BookingGuest, Long> {
    List<BookingGuest> findByBookingReference(String bookingReference);
}

