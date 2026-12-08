package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.NightlifeEvent;

public interface NightlifeEventRepository extends JpaRepository<NightlifeEvent, String> {
    Optional<NightlifeEvent> findBySlug(String slug);
    List<NightlifeEvent> findByActiveTrueOrderByStartDateTimeAsc();
    List<NightlifeEvent> findByVenueIdAndActiveTrueOrderByStartDateTimeAsc(String venueId);
}

