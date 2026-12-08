package com.payment.gateway.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.payment.gateway.entity.InventoryHold;

public interface InventoryHoldRepository extends JpaRepository<InventoryHold, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT h FROM InventoryHold h WHERE h.holdToken = :token")
    Optional<InventoryHold> findByHoldTokenForUpdate(@Param("token") String token);

    List<InventoryHold> findByStatusAndExpiresAtBefore(String status, LocalDateTime cutoff);

    List<InventoryHold> findByEventIdAndStatusIn(String eventId, List<String> statuses);
}

