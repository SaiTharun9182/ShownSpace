package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.DigitalPass;

public interface DigitalPassRepository extends JpaRepository<DigitalPass, String> {
    List<DigitalPass> findByBookingReference(String bookingReference);
    Optional<DigitalPass> findByQrToken(String qrToken);
    List<DigitalPass> findByEventId(String eventId);
}

