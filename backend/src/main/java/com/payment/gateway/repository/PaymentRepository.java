package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.Payment;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByProviderOrderId(String providerOrderId);

    Optional<Payment> findByProviderPaymentId(String providerPaymentId);

    List<Payment> findByBookingReference(String bookingReference);

    Optional<Payment> findTopByBookingReferenceOrderByIdDesc(String bookingReference);

    List<Payment> findByRoomReference(String roomReference);

    Optional<Payment> findByRoomReferenceAndParticipantEmail(String roomReference, String participantEmail);
}
