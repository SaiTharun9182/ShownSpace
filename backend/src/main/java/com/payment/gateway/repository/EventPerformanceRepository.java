package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.EventPerformance;

public interface EventPerformanceRepository extends JpaRepository<EventPerformance, Long> {
    List<EventPerformance> findByEventIdOrderByDisplayOrderAsc(String eventId);
    List<EventPerformance> findByArtistIdIn(List<String> artistIds);
    void deleteByEventId(String eventId);
}

