package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.NightlifeReview;

public interface NightlifeReviewRepository extends JpaRepository<NightlifeReview, Long> {
    Optional<NightlifeReview> findByBookingReference(String bookingReference);
    List<NightlifeReview> findByVenueIdAndModerationStatusOrderByCreatedAtDesc(String venueId, String moderationStatus);
    List<NightlifeReview> findByEventIdAndModerationStatusOrderByCreatedAtDesc(String eventId, String moderationStatus);
    List<NightlifeReview> findByUserMobile(String userMobile);
    List<NightlifeReview> findByModerationStatusInOrderByCreatedAtDesc(List<String> statuses);
    List<NightlifeReview> findAllByOrderByCreatedAtDesc();
}

