package com.payment.gateway.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.payment.gateway.entity.GiftCardEntity;
import com.payment.gateway.repository.GiftCardRepository;

@Service
public class GiftCardService {

    private static final Logger logger = LoggerFactory.getLogger(GiftCardService.class);
    private final GiftCardRepository giftCardRepository;

    public GiftCardService(GiftCardRepository giftCardRepository) {
        this.giftCardRepository = giftCardRepository;
    }

    public List<Map<String, Object>> getCatalog() {
        List<Map<String, Object>> list = new ArrayList<>();

        Map<String, Object> card1 = new LinkedHashMap<>();
        card1.put("id", "gc-500");
        card1.put("title", "Experience Starter Card");
        card1.put("denomination", 500);
        card1.put("theme", "cinema_deluxe");
        card1.put("badge", "Popular Gift");
        card1.put("description", "Perfect for movie premieres, comedy nights, and club passes.");
        list.add(card1);

        Map<String, Object> card2 = new LinkedHashMap<>();
        card2.put("id", "gc-1000");
        card2.put("title", "Concert & Fest Delight");
        card2.put("denomination", 1000);
        card2.put("theme", "neon_vip");
        card2.put("badge", "Best Value");
        card2.put("description", "Ideal for live arena music, DJ festivals, and theater tickets.");
        list.add(card2);

        Map<String, Object> card3 = new LinkedHashMap<>();
        card3.put("id", "gc-2500");
        card3.put("title", "VIP Arena Royale Pass");
        card3.put("denomination", 2500);
        card3.put("theme", "music_fest");
        card3.put("badge", "Premium VIP");
        card3.put("description", "Full access for multi-pass music festivals and luxury lounges.");
        list.add(card3);

        Map<String, Object> card4 = new LinkedHashMap<>();
        card4.put("id", "gc-5000");
        card4.put("title", "Celebration Megapass Card");
        card4.put("denomination", 5000);
        card4.put("theme", "birthday_star");
        card4.put("badge", "Ultimate Gifter");
        card4.put("description", "Unlimited fun for corporate rewards, wedding gifts, and birthdays.");
        list.add(card4);

        return list;
    }

    public Map<String, Object> checkBalance(String code, String pin) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (code == null || code.trim().isEmpty()) {
            res.put("valid", false);
            res.put("message", "Gift card code is required");
            return res;
        }

        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        Optional<GiftCardEntity> opt = giftCardRepository.findByCodeIgnoreCase(normalizedCode);
        if (opt.isEmpty()) {
            res.put("valid", false);
            res.put("message", "Gift card code not found: " + normalizedCode);
            return res;
        }

        GiftCardEntity gc = opt.get();
        if (gc.getStatus() == null || gc.getStatus().isBlank()) {
            gc.setStatus("ACTIVE");
            giftCardRepository.save(gc);
        }

        if (pin != null && !pin.isBlank() && gc.getPin() != null && !gc.getPin().equals(pin.trim())) {
            res.put("valid", false);
            res.put("message", "Invalid security PIN for gift card");
            return res;
        }

        if (!"ACTIVE".equalsIgnoreCase(gc.getStatus())) {
            res.put("valid", false);
            res.put("message", "Gift card is " + gc.getStatus());
            return res;
        }

        if (gc.getExpiryDate() != null && LocalDateTime.now().isAfter(gc.getExpiryDate())) {
            res.put("valid", false);
            res.put("message", "Gift card expired on " + gc.getExpiryDate());
            return res;
        }

        res.put("valid", true);
        res.put("code", gc.getCode());
        res.put("currentBalance", gc.getCurrentBalance());
        res.put("initialBalance", gc.getInitialBalance());
        res.put("recipientName", gc.getRecipientName());
        res.put("recipientEmail", gc.getRecipientEmail());
        res.put("theme", gc.getTheme());
        res.put("expiryDate", gc.getExpiryDate() != null ? gc.getExpiryDate().toString() : "");
        res.put("status", gc.getStatus());
        res.put("message", "Available gift card balance: ₹" + gc.getCurrentBalance());
        return res;
    }

    public Map<String, Object> validateAndCalculateDeduction(String code, String pin, BigDecimal payableAmount) {
        Map<String, Object> balanceCheck = checkBalance(code, pin);
        if (!Boolean.TRUE.equals(balanceCheck.get("valid"))) {
            balanceCheck.put("deduction", BigDecimal.ZERO);
            return balanceCheck;
        }

        BigDecimal balance = (BigDecimal) balanceCheck.get("currentBalance");
        if (balance == null || balance.compareTo(BigDecimal.ZERO) <= 0) {
            balanceCheck.put("valid", false);
            balanceCheck.put("deduction", BigDecimal.ZERO);
            balanceCheck.put("message", "Gift card balance is ₹0.00");
            return balanceCheck;
        }

        BigDecimal deduction = balance;
        if (payableAmount != null && deduction.compareTo(payableAmount) > 0) {
            deduction = payableAmount;
        }

        balanceCheck.put("deduction", deduction);
        balanceCheck.put("remainingBalanceAfterUse", balance.subtract(deduction));
        balanceCheck.put("message", "Applied ₹" + deduction + " from gift card balance!");
        return balanceCheck;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deductBalance(String code, BigDecimal amount) {
        if (code == null || code.isBlank() || amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) return;
        giftCardRepository.findByCodeIgnoreCase(code.trim()).ifPresent(gc -> {
            BigDecimal current = gc.getCurrentBalance();
            BigDecimal updated = current.subtract(amount);
            if (updated.compareTo(BigDecimal.ZERO) < 0) {
                updated = BigDecimal.ZERO;
            }
            gc.setCurrentBalance(updated);
            if (updated.compareTo(BigDecimal.ZERO) == 0) {
                gc.setStatus("DEPLETED");
            }
            giftCardRepository.save(gc);
            logger.info("Deducted ₹{} from gift card {}. Remaining: ₹{}", amount, gc.getCode(), updated);
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void restoreBalance(String code, BigDecimal amount) {
        if (code == null || code.isBlank() || amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) return;
        giftCardRepository.findByCodeIgnoreCase(code.trim()).ifPresent(gc -> {
            BigDecimal current = gc.getCurrentBalance() != null ? gc.getCurrentBalance() : BigDecimal.ZERO;
            BigDecimal updated = current.add(amount);
            gc.setCurrentBalance(updated);
            gc.setStatus("ACTIVE");
            giftCardRepository.save(gc);
            logger.info("Restored ₹{} to gift card {}. New Balance: ₹{}", amount, gc.getCode(), updated);
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public GiftCardEntity purchaseGiftCard(String senderName, String senderEmail, String recipientName,
                                          String recipientEmail, String message, String theme, BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Gift card amount must be positive");
        }
        String code = "GIFT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        String pin = String.format("%04d", new Random().nextInt(10000));

        GiftCardEntity gc = new GiftCardEntity(
                code,
                pin,
                amount,
                recipientName,
                recipientEmail,
                senderName,
                message,
                theme != null ? theme : "neon_vip"
        );
        gc.setSenderEmail(senderEmail);
        return giftCardRepository.save(gc);
    }

    public List<GiftCardEntity> getMyGiftCards(String email) {
        if (email == null || email.isBlank()) return Collections.emptyList();
        return giftCardRepository.findByRecipientEmailIgnoreCase(email.trim());
    }
}

