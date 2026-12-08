package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.VenueStaffAssignment;

public interface VenueStaffAssignmentRepository extends JpaRepository<VenueStaffAssignment, Long> {
    List<VenueStaffAssignment> findByVenueIdAndActiveTrue(String venueId);
    List<VenueStaffAssignment> findByStaffMobileAndActiveTrue(String staffMobile);
    Optional<VenueStaffAssignment> findByVenueIdAndStaffMobile(String venueId, String staffMobile);
}

