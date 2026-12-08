package com.payment.gateway.repository;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.payment.gateway.entity.EventOrganiserVenue;
public interface EventOrganiserVenueRepository extends JpaRepository<EventOrganiserVenue, String> {
    Optional<EventOrganiserVenue> findBySlugAndActiveTrue(String slug);
    List<EventOrganiserVenue> findByActiveTrueOrderByNameAsc();
    List<EventOrganiserVenue> findByOwnerMobileAndActiveTrueOrderByNameAsc(String ownerMobile);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from EventOrganiserVenue v where v.id = :id and v.active = true")
    Optional<EventOrganiserVenue> findLockedActiveById(@Param("id") String id);
}
