package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.NightlifeVenue;

public interface NightlifeVenueRepository extends JpaRepository<NightlifeVenue, String> {
    Optional<NightlifeVenue> findBySlug(String slug);
    List<NightlifeVenue> findByActiveTrue();
    List<NightlifeVenue> findByActiveTrueAndApprovalStatusOrderByCreatedAtDesc(String approvalStatus);
    List<NightlifeVenue> findByCityIgnoreCaseAndActiveTrue(String city);
    List<NightlifeVenue> findByOwnerMobileOrderByCreatedAtDesc(String ownerMobile);
    List<NightlifeVenue> findByApprovalStatusOrderByLastSubmittedAtDesc(String approvalStatus);
}

