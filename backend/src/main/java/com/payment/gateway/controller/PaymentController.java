package com.payment.gateway.controller;

import java.util.LinkedHashMap;
import java.util.Map;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.payment.gateway.dto.CreateOrderRequest;
import com.payment.gateway.dto.CreateOrderResponse;
import com.payment.gateway.dto.SquadOrderRequest;
import com.payment.gateway.dto.VerifyPaymentRequest;
import com.payment.gateway.dto.VerifyPaymentResponse;
import com.payment.gateway.entity.Customer;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.repository.CustomerRepository;
import com.payment.gateway.repository.EmailOtpRepository;
import com.payment.gateway.repository.PaymentRepository;
import com.payment.gateway.repository.SmsOtpRepository;
import com.payment.gateway.service.BookingPaymentService;
import com.payment.gateway.service.PaymentReceiptService;
import com.payment.gateway.service.PaymentService;

@RestController
@RequestMapping("/events-api/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final BookingPaymentService bookingPaymentService;
    private final PaymentRepository paymentRepository;
    private final CustomerRepository customerRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final SmsOtpRepository smsOtpRepository;
    private final PaymentReceiptService paymentReceiptService;
    private final com.payment.gateway.service.RazorpayService razorpayService;

    @org.springframework.beans.factory.annotation.Value("${payment.demo.enabled:true}")
    private boolean demoPaymentEnabled;

    @org.springframework.beans.factory.annotation.Value("${payment.mode:SANDBOX}")
    private String paymentMode;

    public PaymentController(
            PaymentService paymentService,
            BookingPaymentService bookingPaymentService,
            PaymentRepository paymentRepository,
            CustomerRepository customerRepository,
            EmailOtpRepository emailOtpRepository,
            SmsOtpRepository smsOtpRepository,
            PaymentReceiptService paymentReceiptService,
            com.payment.gateway.service.RazorpayService razorpayService) {
        this.paymentService = paymentService;
        this.bookingPaymentService = bookingPaymentService;
        this.paymentRepository = paymentRepository;
        this.customerRepository = customerRepository;
        this.emailOtpRepository = emailOtpRepository;
        this.smsOtpRepository = smsOtpRepository;
        this.paymentReceiptService = paymentReceiptService;
        this.razorpayService = razorpayService;
    }

    @GetMapping("/demo-signature")
    public ResponseEntity<?> getDemoSignature(
            @RequestParam String orderId,
            @RequestParam String paymentId) {
        if (!demoPaymentEnabled || "PRODUCTION".equalsIgnoreCase(paymentMode)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Test signature generation is disabled in production mode."));
        }
        String sig = razorpayService.generateTestSignature(orderId, paymentId);
        return ResponseEntity.ok(Map.of(
                "orderId", orderId,
                "paymentId", paymentId,
                "signature", sig
        ));
    }


    /**
     * Razorpay Order Creation for Event Bookings.
     * Recalculates authoritative price on server, validates ticket availability and attendees,
     * and returns the Razorpay order ID and public key.
     */
    @PostMapping("/create-order")
    public ResponseEntity<?> createRazorpayOrder(@Valid @RequestBody CreateOrderRequest request) {
        try {
            CreateOrderResponse response = bookingPaymentService.createOrder(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to create payment order: " + ex.getMessage()));
        }
    }

    /**
     * Razorpay Order Creation for Squad / Shared Bookings.
     * Supports Mode A (Pay for Everyone) and Mode B (Split Payment).
     */
    @PostMapping("/squad/create-order")
    public ResponseEntity<?> createSquadRazorpayOrder(@Valid @RequestBody SquadOrderRequest request) {
        try {
            CreateOrderResponse response = bookingPaymentService.createSquadOrder(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to create squad payment order: " + ex.getMessage()));
        }
    }

    /**
     * Razorpay Payment Verification.
     * Verifies HMAC-SHA256 signature, matches order and booking, marks payment SUCCESS,
     * confirms booking, and generates official receipt.
     */
    @PostMapping("/verify")
    public ResponseEntity<?> verifyRazorpayPayment(@Valid @RequestBody VerifyPaymentRequest request) {
        try {
            VerifyPaymentResponse response = bookingPaymentService.verifyPayment(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage(), "verified", false));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Payment verification error: " + ex.getMessage(), "verified", false));
        }
    }

    /**
     * Razorpay Webhook Endpoint.
     * Validates X-Razorpay-Signature with webhook secret and processes event asynchronously.
     */
    @PostMapping("/webhook")
    public ResponseEntity<?> handleRazorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        boolean processed = bookingPaymentService.processWebhook(rawPayload, signature);
        if (processed) {
            return ResponseEntity.ok(Map.of("status", "ok", "message", "Webhook processed successfully"));
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("status", "error", "message", "Webhook signature verification failed"));
        }
    }

    /**
     * Retrieve payment and confirmation status by booking reference.
     */
    @GetMapping("/booking/{bookingReference}")
    public ResponseEntity<?> getPaymentByBookingReference(@PathVariable String bookingReference) {
        var payments = paymentRepository.findByBookingReference(bookingReference);
        if (payments.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "No payment records found for booking reference: " + bookingReference));
        }
        Payment latest = payments.get(payments.size() - 1);
        return ResponseEntity.ok(latest);
    }

    /**
     * Legacy Demo Payment Endpoint (Kept for backwards compatibility with earlier demo flow).
     */
    @PostMapping
    public ResponseEntity<?> createLegacyDemoPayment(@RequestBody Map<String, String> request) {
        try {
            String customerIdText = request.get("customerId");
            if (customerIdText == null || customerIdText.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Customer ID is required."));
            }

            Long customerId = Long.parseLong(customerIdText);
            Customer customer = customerRepository.findById(customerId).orElse(null);
            if (customer == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Customer not found."));
            }

            var emailOtp = emailOtpRepository.findTopByCustomerIdOrderByIdDesc(customerId).orElse(null);
            if (emailOtp == null || !emailOtp.isVerified()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Please verify your email OTP first."));
            }

            var smsOtp = smsOtpRepository.findTopByCustomerIdOrderByIdDesc(customerId).orElse(null);
            if (smsOtp == null || !smsOtp.isVerified()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Please verify your SMS OTP first."));
            }

            Payment payment = paymentService.createPayment(customerId, request);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message", "Payment record created");
            response.put("demoMode", true);
            response.put("paymentId", payment.getId());
            response.put("customerId", payment.getCustomerId());
            response.put("amount", payment.getAmount());
            response.put("paymentMethod", payment.getPaymentMethod());
            response.put("paymentStatus", payment.getPaymentStatus());
            response.put("clearanceStatus", payment.getClearanceStatus() == null ? "NOT_APPLICABLE" : payment.getClearanceStatus());
            response.put("notice", "Demo payment only. No real money was transferred.");

            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
                var receipt = paymentReceiptService.generateReceipt(payment.getId());
                response.put("receipt", receipt);
                response.put("receiptGenerated", true);
            } else {
                response.put("receiptGenerated", false);
                response.put("receiptMessage", "A receipt will be available if the payment succeeds.");
            }

            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (NumberFormatException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid customer ID."));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to create payment: " + ex.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPaymentById(@PathVariable Long id) {
        return paymentRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "Payment not found.")));
    }
}
