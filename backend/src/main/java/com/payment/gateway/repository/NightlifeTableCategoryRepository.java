package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.payment.gateway.entity.NightlifeTableCategory;

public interface NightlifeTableCategoryRepository extends JpaRepository<NightlifeTableCategory, String> {
    List<NightlifeTableCategory> findByEventIdAndActiveTrueOrderByReservationFeeAsc(String eventId);
    List<NightlifeTableCategory> findByEventIdOrderByReservationFeeAsc(String eventId);
    List<NightlifeTableCategory> findByVenueIdAndActiveTrue(String venueId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM NightlifeTableCategory t WHERE t.id = :id")
    Optional<NightlifeTableCategory> findByIdForUpdate(@Param("id") String id);
}

