package com.payment.gateway.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.payment.gateway.entity.CouponEntity;
import com.payment.gateway.repository.CouponRepository;

@Service
public class CouponService {

    private static final Logger logger = LoggerFactory.getLogger(CouponService.class);
    private final CouponRepository couponRepository;

    public CouponService(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    public List<CouponEntity> getActiveCoupons() {
        return couponRepository.findByActiveTrue();
    }

    public List<CouponEntity> getCouponsForCategory(String category) {
        if (category == null || category.isBlank() || category.equalsIgnoreCase("all")) {
            return getActiveCoupons();
        }
        List<CouponEntity> all = couponRepository.findByActiveTrue();
        return all.stream()
                .filter(c -> c.getApplicableCategory() == null 
                        || c.getApplicableCategory().isBlank() 
                        || c.getApplicableCategory().equalsIgnoreCase(category))
                .toList();
    }

    /**
     * Authoritatively validates a coupon and returns discount details
     */
    public Map<String, Object> validateAndCalculateDiscount(String code, BigDecimal subtotal, String categorySlug, String eventId) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (code == null || code.trim().isEmpty()) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "No promo code provided");
            return res;
        }

        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        Optional<CouponEntity> opt = couponRepository.findByCodeIgnoreCase(normalizedCode);

        // Built-in hardcoded fallback if database seed hasn't run yet
        if (opt.isEmpty()) {
            if ("ZINI10".equals(normalizedCode) || "SQUAD10".equals(normalizedCode) || "FIRSTSQUAD".equals(normalizedCode)) {
                BigDecimal disc = subtotal != null ? subtotal.multiply(new BigDecimal("0.10")).setScale(0, RoundingMode.HALF_UP) : BigDecimal.ZERO;
                res.put("valid", true);
                res.put("code", normalizedCode);
                res.put("discount", disc);
                res.put("discountType", "PERCENTAGE");
                res.put("discountPercent", 10);
                res.put("message", "10% promotion applied successfully!");
                return res;
            }
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Invalid or unknown promo code: " + normalizedCode);
            return res;
        }

        CouponEntity coupon = opt.get();
        LocalDateTime now = LocalDateTime.now();

        if (!coupon.isActive()) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Coupon code is currently inactive");
            return res;
        }

        if (coupon.getValidFrom() != null && now.isBefore(coupon.getValidFrom())) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Coupon code is not yet valid");
            return res;
        }

        if (coupon.getValidUntil() != null && now.isAfter(coupon.getValidUntil())) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Coupon code has expired");
            return res;
        }

        if (coupon.getUsageLimit() != null && coupon.getUsageCount() >= coupon.getUsageLimit()) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Coupon usage limit reached");
            return res;
        }

        if (subtotal != null && coupon.getMinimumOrderAmount() != null 
                && subtotal.compareTo(coupon.getMinimumOrderAmount()) < 0) {
            res.put("valid", false);
            res.put("discount", BigDecimal.ZERO);
            res.put("message", "Minimum order subtotal of ₹" + coupon.getMinimumOrderAmount() + " required");
            return res;
        }

        if (coupon.getApplicableCategory() != null && !coupon.getApplicableCategory().isBlank()
                && categorySlug != null && !categorySlug.isBlank()) {
            if (!coupon.getApplicableCategory().equalsIgnoreCase(categorySlug)) {
                res.put("valid", false);
                res.put("discount", BigDecimal.ZERO);
                res.put("message", "Coupon only valid for " + coupon.getApplicableCategory() + " events");
                return res;
            }
        }

        BigDecimal calculatedDiscount = BigDecimal.ZERO;
        if ("FIXED".equalsIgnoreCase(coupon.getDiscountType())) {
            calculatedDiscount = coupon.getDiscountValue();
        } else {
            // PERCENTAGE
            BigDecimal pct = coupon.getDiscountValue().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
            calculatedDiscount = (subtotal != null ? subtotal : BigDecimal.ZERO).multiply(pct).setScale(0, RoundingMode.HALF_UP);
            if (coupon.getMaxDiscountAmount() != null && calculatedDiscount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                calculatedDiscount = coupon.getMaxDiscountAmount();
            }
        }

        if (subtotal != null && calculatedDiscount.compareTo(subtotal) > 0) {
            calculatedDiscount = subtotal;
        }

        res.put("valid", true);
        res.put("code", coupon.getCode());
        res.put("description", coupon.getDescription());
        res.put("discountType", coupon.getDiscountType());
        res.put("discountValue", coupon.getDiscountValue());
        res.put("discount", calculatedDiscount);
        res.put("badge", coupon.getBadge());
        res.put("message", "Coupon " + coupon.getCode() + " applied successfully! Saved ₹" + calculatedDiscount);
        return res;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void recordCouponUsage(String code) {
        if (code == null || code.isBlank()) return;
        couponRepository.findByCodeIgnoreCase(code.trim()).ifPresent(coupon -> {
            coupon.setUsageCount(coupon.getUsageCount() + 1);
            couponRepository.save(coupon);
            logger.info("Incremented usage for coupon {}: count={}", coupon.getCode(), coupon.getUsageCount());
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public CouponEntity createCoupon(CouponEntity coupon) {
        coupon.setCode(coupon.getCode().trim().toUpperCase(Locale.ROOT));
        return couponRepository.save(coupon);
    }
}

