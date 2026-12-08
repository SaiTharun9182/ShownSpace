package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.payment.gateway.entity.NightlifeTicketTier;

public interface NightlifeTicketTierRepository extends JpaRepository<NightlifeTicketTier, String> {
    List<NightlifeTicketTier> findByEventIdAndActiveTrueOrderByPriceAsc(String eventId);
    List<NightlifeTicketTier> findByEventIdOrderByPriceAsc(String eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM NightlifeTicketTier t WHERE t.id = :id")
    Optional<NightlifeTicketTier> findByIdForUpdate(@Param("id") String id);
}

