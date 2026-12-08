package com.payment.gateway.repository;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.EventOrganiserBooking;
public interface EventOrganiserBookingRepository extends JpaRepository<EventOrganiserBooking, String> {
    List<EventOrganiserBooking> findByCustomerMobileOrderByCreatedAtDesc(String mobile);
    List<EventOrganiserBooking> findAllByOrderByCreatedAtDesc();
    List<EventOrganiserBooking> findByOwnerMobileOrderByCreatedAtDesc(String mobile);
    List<EventOrganiserBooking> findByVenueIdAndEventDateAndTimeSlotAndStatusIn(String venueId, LocalDate eventDate, String timeSlot, Collection<String> statuses);
    List<EventOrganiserBooking> findByVenueIdAndEventDateBetweenAndStatusIn(String venueId, LocalDate from, LocalDate to, Collection<String> statuses);
    Optional<EventOrganiserBooking> findByProviderOrderId(String providerOrderId);
}
