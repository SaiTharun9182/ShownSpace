package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.PassCheckInLog;

public interface PassCheckInLogRepository extends JpaRepository<PassCheckInLog, Long> {
    List<PassCheckInLog> findByBookingReferenceOrderByCheckedInAtDesc(String bookingReference);
    List<PassCheckInLog> findByEventIdOrderByCheckedInAtDesc(String eventId);
    boolean existsByBookingReference(String bookingReference);
}

