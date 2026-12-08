package com.payment.gateway.repository;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.EventOrganiserCategory;
public interface EventOrganiserCategoryRepository extends JpaRepository<EventOrganiserCategory, String> {
    Optional<EventOrganiserCategory> findBySlugAndActiveTrue(String slug);
    List<EventOrganiserCategory> findByActiveTrueOrderByNameAsc();
}
