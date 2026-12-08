package com.payment.gateway.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.payment.gateway.entity.GiftCardEntity;

@Repository
public interface GiftCardRepository extends JpaRepository<GiftCardEntity, Long> {

    Optional<GiftCardEntity> findByCodeIgnoreCase(String code);

    Optional<GiftCardEntity> findByCodeIgnoreCaseAndPin(String code, String pin);

    List<GiftCardEntity> findByRecipientEmailIgnoreCase(String recipientEmail);

    List<GiftCardEntity> findByStatus(String status);
}

