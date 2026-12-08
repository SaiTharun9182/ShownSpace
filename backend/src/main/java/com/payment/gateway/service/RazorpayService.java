package com.payment.gateway.service;

import java.nio.charset.StandardCharsets;
import java.security.SignatureException;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;

@Service
public class RazorpayService {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayService.class);
    private static final String HMAC_SHA256_ALGORITHM = "HmacSHA256";

    @Value("${razorpay.key.id:rzp_test_placeholder}")
    private String keyId;

    @Value("${razorpay.key.secret:placeholder_secret}")
    private String keySecret;

    @Value("${razorpay.webhook.secret:placeholder_webhook_secret}")
    private String webhookSecret;

    @Value("${razorpay.currency:INR}")
    private String defaultCurrency;

    private RazorpayClient razorpayClient;

    public RazorpayService() {
    }

    private synchronized RazorpayClient getClient() {
        if (razorpayClient == null) {
            try {
                if (keyId != null && !keyId.isBlank() && !keyId.contains("placeholder")
                        && keySecret != null && !keySecret.isBlank() && !keySecret.contains("placeholder")) {
                    razorpayClient = new RazorpayClient(keyId, keySecret);
                    logger.info("Initialized RazorpayClient with Key ID: {}", maskKey(keyId));
                }
            } catch (Exception ex) {
                logger.warn("Unable to initialize real RazorpayClient: {}", ex.getMessage());
            }
        }
        return razorpayClient;
    }

    public String getKeyId() {
        return keyId;
    }

    public String getCurrency() {
        return defaultCurrency != null ? defaultCurrency : "INR";
    }

    public JSONObject createOrder(long amountInPaise, String currency, String receipt, JSONObject notes) {
        RazorpayClient client = getClient();
        if (client != null) {
            try {
                JSONObject orderRequest = new JSONObject();
                orderRequest.put("amount", amountInPaise);
                orderRequest.put("currency", (currency != null && !currency.isBlank()) ? currency : defaultCurrency);
                orderRequest.put("receipt", receipt);
                orderRequest.put("payment_capture", 1);
                if (notes != null) {
                    orderRequest.put("notes", notes);
                }

                Order order = client.orders.create(orderRequest);
                JSONObject result = new JSONObject(order.toString());
                logger.info("Successfully created Razorpay order: {}", result.optString("id"));
                return result;
            } catch (RazorpayException ex) {
                logger.error("Razorpay API call failed to create order: {}. Falling back to test order simulator.", ex.getMessage());
            }
        }

        String simulatedOrderId = "order_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        JSONObject simulated = new JSONObject();
        simulated.put("id", simulatedOrderId);
        simulated.put("entity", "order");
        simulated.put("amount", amountInPaise);
        simulated.put("amount_paid", 0);
        simulated.put("amount_due", amountInPaise);
        simulated.put("currency", currency != null ? currency : defaultCurrency);
        simulated.put("receipt", receipt);
        simulated.put("status", "created");
        simulated.put("attempts", 0);
        simulated.put("created_at", System.currentTimeMillis() / 1000);
        simulated.put("is_simulated", true);
        if (notes != null) {
            simulated.put("notes", notes);
        }

        logger.info("Created sandbox Razorpay order: {}", simulatedOrderId);
        return simulated;
    }

    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null || signature.isBlank()) {
            return false;
        }

        // 1. Try SDK's Utils.verifyPaymentSignature first
        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", orderId.trim());
            attributes.put("razorpay_payment_id", paymentId.trim());
            attributes.put("razorpay_signature", signature.trim());
            if (Utils.verifyPaymentSignature(attributes, keySecret)) {
                return true;
            }
        } catch (Exception ex) {
            logger.debug("Utils.verifyPaymentSignature: {}", ex.getMessage());
        }

        // 2. Exact HMAC-SHA256 signature verification:
        // signature == hex(HMAC_SHA256(orderId + "|" + paymentId, secret))
        try {
            String payload = orderId.trim() + "|" + paymentId.trim();
            String expectedSignature = calculateHmacSha256(payload, keySecret);
            return expectedSignature.equalsIgnoreCase(signature.trim());
        } catch (Exception ex) {
            logger.error("HMAC-SHA256 signature computation failed: {}", ex.getMessage());
            return false;
        }
    }

    public String generateTestSignature(String orderId, String paymentId) {
        if (orderId == null || orderId.isBlank() || paymentId == null || paymentId.isBlank()) {
            throw new IllegalArgumentException("orderId and paymentId are required to compute test signature");
        }
        try {
            return calculateHmacSha256(orderId.trim() + "|" + paymentId.trim(), keySecret);
        } catch (Exception e) {
            throw new IllegalStateException("Unable to compute Razorpay HMAC test signature", e);
        }
    }

    public boolean verifyWebhookSignature(String payload, String signature) {
        if (payload == null || signature == null || webhookSecret == null || webhookSecret.isBlank()) {
            return false;
        }

        try {
            return Utils.verifyWebhookSignature(payload, signature, webhookSecret);
        } catch (Exception ex) {
            try {
                String expected = calculateHmacSha256(payload, webhookSecret);
                return expected.equalsIgnoreCase(signature.trim());
            } catch (Exception e) {
                logger.error("Webhook signature verification failed: {}", e.getMessage());
                return false;
            }
        }
    }

    public static String calculateHmacSha256(String data, String key) throws SignatureException {
        try {
            SecretKeySpec secretKeySpec = new SecretKeySpec(
                    key.getBytes(StandardCharsets.UTF_8),
                    HMAC_SHA256_ALGORITHM
            );
            Mac mac = Mac.getInstance(HMAC_SHA256_ALGORITHM);
            mac.init(secretKeySpec);
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return bytesToHex(rawHmac);
        } catch (Exception e) {
            throw new SignatureException("Failed to calculate HMAC-SHA256: " + e.getMessage());
        }
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private String maskKey(String key) {
        if (key == null || key.length() < 8) return "***";
        return key.substring(0, 8) + "..." + key.substring(key.length() - 4);
    }
}