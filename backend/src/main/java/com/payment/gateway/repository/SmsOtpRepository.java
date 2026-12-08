
package com.payment.gateway.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payment.gateway.entity.SmsOtp;

public interface SmsOtpRepository
        extends JpaRepository<SmsOtp, Long> {

    Optional<SmsOtp> findTopByCustomerIdOrderByIdDesc(
            Long customerId);
    
}
