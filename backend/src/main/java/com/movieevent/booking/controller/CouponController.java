package com.movieevent.booking.controller;

import com.movieevent.booking.dto.CouponRequest;
import com.movieevent.booking.entity.Coupon;
import com.movieevent.booking.service.CouponService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponService couponService;

    public CouponController(CouponService couponService) {
        this.couponService = couponService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Coupon create(@Valid @RequestBody CouponRequest request) {
        return couponService.create(request);
    }

    @GetMapping
    public List<Coupon> getActiveCoupons() {
        return couponService.getActiveCoupons();
    }

    @GetMapping("/calculate")
    public Map<String, BigDecimal> calculateDiscount(
            @RequestParam String code,
            @RequestParam BigDecimal amount) {

        BigDecimal discount =
                couponService.calculateDiscount(code, amount);

        return Map.of(
                "originalAmount", amount,
                "discountAmount", discount,
                "finalAmount", amount.subtract(discount)
        );
    }

    @PatchMapping("/{id}/deactivate")
    public Coupon deactivate(@PathVariable Long id) {
        return couponService.deactivate(id);
    }
}