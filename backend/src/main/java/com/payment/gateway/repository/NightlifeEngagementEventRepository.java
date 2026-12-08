package com.payment.gateway.repository;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.NightlifeEngagementEvent;

public interface NightlifeEngagementEventRepository extends JpaRepository<NightlifeEngagementEvent, Long> {
    List<NightlifeEngagementEvent> findByCreatedAtAfter(LocalDateTime since);
    List<NightlifeEngagementEvent> findByVenueIdAndCreatedAtAfter(String venueId, LocalDateTime since);
}

