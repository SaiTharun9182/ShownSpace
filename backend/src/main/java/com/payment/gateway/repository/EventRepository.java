package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.EventEntity;

public interface EventRepository extends JpaRepository<EventEntity, String> {

    Optional<EventEntity> findBySlug(String slug);

    List<EventEntity> findByActiveTrue();

    List<EventEntity> findByFeaturedTrueAndActiveTrue();

    List<EventEntity> findByCityIgnoreCaseAndActiveTrue(String city);

    List<EventEntity> findByCategorySlugIgnoreCaseAndActiveTrue(String categorySlug);
}
