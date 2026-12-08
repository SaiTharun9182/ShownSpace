package com.payment.gateway.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.entity.GiftCardEntity;
import com.payment.gateway.service.GiftCardService;

@RestController
@RequestMapping("/events-api/api/giftcards")
public class GiftCardController {

    private final GiftCardService giftCardService;

    public GiftCardController(GiftCardService giftCardService) {
        this.giftCardService = giftCardService;
    }

    @GetMapping("/catalog")
    public ResponseEntity<List<Map<String, Object>>> getCatalog() {
        return ResponseEntity.ok(giftCardService.getCatalog());
    }

    @PostMapping("/check-balance")
    public ResponseEntity<Map<String, Object>> checkBalance(@RequestBody Map<String, Object> req) {
        String code = (String) req.get("code");
        String pin = (String) req.get("pin");
        Map<String, Object> result = giftCardService.checkBalance(code, pin);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateAndCalculateDeduction(@RequestBody Map<String, Object> req) {
        String code = (String) req.get("code");
        String pin = (String) req.get("pin");
        BigDecimal amount = BigDecimal.ZERO;
        if (req.get("amount") != null) {
            try {
                amount = new BigDecimal(req.get("amount").toString());
            } catch (Exception ignored) {
            }
        }
        Map<String, Object> result = giftCardService.validateAndCalculateDeduction(code, pin, amount);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/purchase")
    public ResponseEntity<GiftCardEntity> purchaseGiftCard(@RequestBody Map<String, Object> req) {
        String senderName = (String) req.getOrDefault("senderName", "Guest");
        String senderEmail = (String) req.getOrDefault("senderEmail", "guest@cineplus.demo");
        String recipientName = (String) req.getOrDefault("recipientName", "Friend");
        String recipientEmail = (String) req.getOrDefault("recipientEmail", "friend@cineplus.demo");
        String message = (String) req.getOrDefault("message", "Enjoy the experience!");
        String theme = (String) req.getOrDefault("theme", "neon_vip");

        BigDecimal amount = new BigDecimal("1000");
        if (req.get("amount") != null) {
            try {
                amount = new BigDecimal(req.get("amount").toString());
            } catch (Exception ignored) {
            }
        }

        GiftCardEntity gc = giftCardService.purchaseGiftCard(senderName, senderEmail, recipientName, recipientEmail, message, theme, amount);
        return ResponseEntity.ok(gc);
    }

    @GetMapping("/my-cards")
    public ResponseEntity<List<GiftCardEntity>> getMyCards(@RequestParam String email) {
        return ResponseEntity.ok(giftCardService.getMyGiftCards(email));
    }
}

