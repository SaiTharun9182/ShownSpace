
package com.payment.gateway.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payment.gateway.entity.EmailOtp;

public interface EmailOtpRepository
        extends JpaRepository<EmailOtp, Long> {

    Optional<EmailOtp> findTopByCustomerIdOrderByIdDesc(
            Long customerId);
}
