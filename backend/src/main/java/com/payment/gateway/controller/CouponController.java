package com.payment.gateway.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.entity.CouponEntity;
import com.payment.gateway.service.CouponService;

@RestController
@RequestMapping("/events-api/api/coupons")
public class CouponController {

    private final CouponService couponService;

    public CouponController(CouponService couponService) {
        this.couponService = couponService;
    }

    @GetMapping
    public ResponseEntity<List<CouponEntity>> getAllActiveCoupons(
            @RequestParam(required = false) String category) {
        if (category != null && !category.isBlank()) {
            return ResponseEntity.ok(couponService.getCouponsForCategory(category));
        }
        return ResponseEntity.ok(couponService.getActiveCoupons());
    }

    @PostMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateCoupon(@RequestBody Map<String, Object> req) {
        String code = (String) req.get("code");
        String categorySlug = (String) req.get("categorySlug");
        String eventId = (String) req.get("eventId");

        BigDecimal subtotal = BigDecimal.ZERO;
        if (req.get("subtotal") != null) {
            try {
                subtotal = new BigDecimal(req.get("subtotal").toString());
            } catch (Exception ignored) {
            }
        }

        Map<String, Object> result = couponService.validateAndCalculateDiscount(code, subtotal, categorySlug, eventId);
        return ResponseEntity.ok(result);
    }
}

