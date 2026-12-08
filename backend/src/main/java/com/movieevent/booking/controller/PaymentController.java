
package com.movieevent.booking.controller;

import com.movieevent.booking.service.PaymentService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;
import java.util.Map;
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/demo/{bookingReference}/confirm")
    public ResponseEntity<Map<String, Object>> confirmDemoPayment(
            @PathVariable String bookingReference,
            @RequestParam String method,
            Authentication authentication) {

        return ResponseEntity.ok(
                paymentService.confirmDemoPayment(
                        bookingReference, method, authentication));
    }

@GetMapping("/history")
public ResponseEntity<List<Map<String, Object>>> getPaymentHistory(
        Authentication authentication) {

    return ResponseEntity.ok(
            paymentService.getPaymentHistory(authentication));
}

}
