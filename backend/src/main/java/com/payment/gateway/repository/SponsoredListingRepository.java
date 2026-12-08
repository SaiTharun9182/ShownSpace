package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.SponsoredListing;

public interface SponsoredListingRepository extends JpaRepository<SponsoredListing, String> {
    List<SponsoredListing> findByActiveTrueOrderByPriorityDescCreatedAtDesc();
    List<SponsoredListing> findByVenueIdAndActiveTrue(String venueId);
    List<SponsoredListing> findAllByOrderByCreatedAtDesc();
}

