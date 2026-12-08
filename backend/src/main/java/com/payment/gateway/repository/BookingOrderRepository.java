package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.BookingOrder;

public interface BookingOrderRepository extends JpaRepository<BookingOrder, Long> {

    Optional<BookingOrder> findByBookingReference(String bookingReference);

    Optional<BookingOrder> findByProviderOrderId(String providerOrderId);

    List<BookingOrder> findByRoomId(String roomId);

    Optional<BookingOrder> findTopByRoomIdOrderByIdDesc(String roomId);

    List<BookingOrder> findByAttendeeEmailIgnoreCaseOrderByCreatedAtDesc(String attendeeEmail);

    List<BookingOrder> findByAttendeePhoneOrderByCreatedAtDesc(String attendeePhone);

    List<BookingOrder> findByUserMobileOrderByCreatedAtDesc(String userMobile);

    Optional<BookingOrder> findByIdempotencyKey(String idempotencyKey);

    List<BookingOrder> findByEventIdAndBookingStatus(String eventId, String bookingStatus);

    List<BookingOrder> findByVenueIdAndBookingStatus(String venueId, String bookingStatus);

    List<BookingOrder> findAllByOrderByCreatedAtDesc();
}

