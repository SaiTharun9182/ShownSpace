
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingSeatRepository
        extends JpaRepository<BookingSeat, Long> {

    List<BookingSeat> findByBooking_Id(Long bookingId);

List<BookingSeat> findByBooking_MobileNumber(String mobileNumber);

boolean existsByShowSeat_IdAndBooking_Status(
        Long showSeatId, String status);

}
