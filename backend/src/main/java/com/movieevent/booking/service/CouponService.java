package com.movieevent.booking.service;

import com.movieevent.booking.dto.CouponRequest;
import com.movieevent.booking.entity.Coupon;
import com.movieevent.booking.repository.CouponRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class CouponService {

    private final CouponRepository couponRepository;

    public CouponService(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    @Transactional
    public Coupon create(CouponRequest request) {
        validateDates(request);

        String code = request.getCode().trim().toUpperCase();

        if (couponRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Coupon code already exists"
            );
        }

        Coupon coupon = new Coupon();
        copyRequest(request, coupon);
        coupon.setCode(code);
        coupon.setUsageCount(0);
        coupon.setActive(true);

        return couponRepository.save(coupon);
    }

    public List<Coupon> getActiveCoupons() {
        return couponRepository.findByActiveTrue();
    }

    @Transactional
    public Coupon deactivate(Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Coupon not found"
                ));

        coupon.setActive(false);
        return couponRepository.save(coupon);
    }

    public BigDecimal calculateDiscount(
            String code,
            BigDecimal amount) {

        if (amount == null || amount.signum() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount must be zero or greater"
            );
        }

        Coupon coupon = couponRepository
                .findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Coupon not found"
                ));

        LocalDateTime now = LocalDateTime.now();

        if (!coupon.isActive()
                || now.isBefore(coupon.getValidFrom())
                || now.isAfter(coupon.getValidUntil())
                || coupon.getUsageCount() >= coupon.getUsageLimit()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Coupon is expired, inactive, or fully used"
            );
        }

        if (amount.compareTo(coupon.getMinimumAmount()) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking amount does not meet the coupon minimum"
            );
        }

        return amount.multiply(coupon.getDiscountPercent())
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
    }

    /** Validates the coupon, counts one use, and returns the discount amount. */
    @Transactional
    public BigDecimal redeem(String code, BigDecimal amount) {
        BigDecimal discount = calculateDiscount(code, amount);
        Coupon coupon = couponRepository
                .findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Coupon not found"));
        coupon.setUsageCount(coupon.getUsageCount() + 1);
        couponRepository.save(coupon);
        return discount;
    }

    private void validateDates(CouponRequest request) {
        if (!request.getValidUntil().isAfter(request.getValidFrom())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Coupon expiry must be after its start date"
            );
        }
    }

    private void copyRequest(CouponRequest request, Coupon coupon) {
        coupon.setDescription(request.getDescription().trim());
        coupon.setDiscountPercent(request.getDiscountPercent());
        coupon.setMinimumAmount(request.getMinimumAmount());
        coupon.setValidFrom(request.getValidFrom());
        coupon.setValidUntil(request.getValidUntil());
        coupon.setUsageLimit(request.getUsageLimit());
    }
}