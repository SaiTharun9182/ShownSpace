
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByBooking_MobileNumberOrderByPaymentTimeDesc(
            String mobileNumber);

    Optional<Payment> findByTransactionReference(
            String transactionReference);

    Optional<Payment> findByBooking_Id(Long bookingId);

    boolean existsByBooking_Id(Long bookingId);
}
