package com.sportshub.payment.controller;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sportshub.domain.Booking;
import com.sportshub.payment.entity.Customer;
import com.sportshub.payment.entity.Payment;
import com.sportshub.payment.repository.CustomerRepository;
import com.sportshub.payment.repository.PaymentRepository;
import com.sportshub.payment.service.PaymentReceiptService;
import com.sportshub.payment.service.PaymentService;
import com.sportshub.repository.BookingRepository;
import com.sportshub.service.BookingService;

@RestController("payflowPaymentController")
@CrossOrigin(origins = "*")
@RequestMapping("/sports-api/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final CustomerRepository customerRepository;
    private final PaymentReceiptService paymentReceiptService;
    private final BookingService bookingService;
    private final BookingRepository bookingRepository;

    public PaymentController(
            PaymentService paymentService,
            PaymentRepository paymentRepository,
            CustomerRepository customerRepository,
            PaymentReceiptService paymentReceiptService,
            BookingService bookingService,
            BookingRepository bookingRepository) {
        this.paymentService = paymentService;
        this.paymentRepository = paymentRepository;
        this.customerRepository = customerRepository;
        this.paymentReceiptService = paymentReceiptService;
        this.bookingService = bookingService;
        this.bookingRepository = bookingRepository;
    }

    // Create a payment record and generate receipt on success
    @PostMapping
    public ResponseEntity<?> createPayment(
            @RequestBody Map<String, String> request) {

        try {
            String customerIdText = request.get("customerId");

            if (customerIdText == null || customerIdText.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of(
                                "message", "Customer ID is required."
                        ));
            }

            Long customerId = Long.parseLong(customerIdText);

            Customer customer = customerRepository.findById(customerId)
                    .orElse(null);

            if (customer == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of(
                                "message", "Customer not found."
                        ));
            }

            Payment payment = paymentService.createPayment(
                    customerId, request);

            Long bId = payment.getBookingId();
            if (bId == null && customer.getBookingId() != null) {
                bId = customer.getBookingId();
                payment.setBookingId(bId);
            }
            if (bId == null && request.get("bookingId") != null && !request.get("bookingId").isBlank()) {
                try {
                    bId = Long.parseLong(request.get("bookingId"));
                    payment.setBookingId(bId);
                } catch (Exception ignored) {}
            }

            if (payment.getPaymentReference() == null || payment.getPaymentReference().isBlank()) {
                payment.setPaymentReference("REF-" + System.currentTimeMillis());
            }
            if (payment.getTransactionReference() == null || payment.getTransactionReference().isBlank()) {
                payment.setTransactionReference("DEMO-TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            }
            payment = paymentRepository.save(payment);

            Map<String, Object> response = new LinkedHashMap<>();

            response.put("message", "Payment record created");
            response.put("demoMode", true);
            response.put("paymentId", payment.getId());
            response.put("customerId", payment.getCustomerId());
            response.put("bookingId", payment.getBookingId());
            response.put("amount", payment.getAmount());
            response.put("paymentMethod", payment.getPaymentMethod());
            response.put("paymentStatus", payment.getPaymentStatus());
            response.put("paymentReference", payment.getPaymentReference());
            response.put("transactionReference", payment.getTransactionReference());
            response.put(
                    "clearanceStatus",
                    payment.getClearanceStatus() == null
                            ? "NOT_APPLICABLE"
                            : payment.getClearanceStatus()
            );

            response.put(
                    "notice",
                    "Demo payment only. No real money was transferred."
            );

            // Generate a receipt for successful payment
            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
                if (bId != null) {
                    try {
                        bookingService.confirm(bId);
                    } catch (Exception ignored) {
                    }
                }

                var receipt = paymentReceiptService
                        .generateReceipt(payment.getId());

                response.put("receipt", receipt);
                response.put("receiptGenerated", true);

            } else {
                response.put("receiptGenerated", false);
                response.put(
                        "receiptMessage",
                        "A receipt will be available if the payment succeeds."
                );
            }

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(response);

        } catch (NumberFormatException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid customer ID."));

        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Unable to create payment. Check the STS Console."
                    ));
        }
    }

    // Handles requests to /api/payments. If requested via browser (Accept: text/html), renders dashboard UI.
    // If requested via JSON API, returns JSON.
    @GetMapping
    public Object getAllPaymentsOrDashboard(HttpServletRequest request) {
        String acceptHeader = request.getHeader("Accept");
        if (acceptHeader != null && acceptHeader.contains("text/html")) {
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                    .body(renderDashboardHtml());
        }
        return ResponseEntity.ok(paymentRepository.findAllByOrderByIdDesc());
    }

    // Explicit HTML Dashboard route
    @GetMapping(value = "/dashboard", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> getPaymentDashboardHtml() {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/html;charset=UTF-8"))
                .body(renderDashboardHtml());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPaymentById(
            @PathVariable Long id) {

        return paymentRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body(Map.of(
                                        "message", "Payment not found."
                                )));
    }

    // Process refund for a payment (24-hour refund SLA)
    @PostMapping("/{id}/refund")
    public ResponseEntity<?> processRefund(@PathVariable Long id) {
        Payment payment = paymentRepository.findById(id).orElse(null);
        if (payment == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Payment record #" + id + " not found."));
        }

        payment.setPaymentStatus("REFUNDED");
        payment.setClearanceStatus("REFUND_COMPLETED");
        payment.setClearedAt(LocalDateTime.now());
        if (payment.getTransactionReference() == null || !payment.getTransactionReference().startsWith("RFND-")) {
            payment.setTransactionReference("RFND-" + payment.getId() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        Payment updatedPayment = paymentRepository.save(payment);

        // Update booking to CANCELLED and REFUNDED if linked
        if (payment.getBookingId() != null) {
            try {
                Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
                if (booking != null) {
                    booking.setStatus(Booking.Status.CANCELLED);
                    booking.setPaymentStatus("REFUNDED");
                    bookingRepository.save(booking);
                }
            } catch (Exception ignored) {}
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Refund of ₹" + (updatedPayment.getAmount() != null ? updatedPayment.getAmount() : "0") + " processed successfully within 24-hour window.");
        response.put("paymentId", updatedPayment.getId());
        response.put("bookingId", updatedPayment.getBookingId());
        response.put("paymentStatus", updatedPayment.getPaymentStatus());
        response.put("paymentReference", updatedPayment.getPaymentReference());
        response.put("transactionReference", updatedPayment.getTransactionReference());
        response.put("clearanceStatus", updatedPayment.getClearanceStatus());
        response.put("clearedAt", updatedPayment.getClearedAt());

        return ResponseEntity.ok(response);
    }

    // Process refund by booking ID
    @PostMapping("/booking/{bookingId}/refund")
    public ResponseEntity<?> processRefundByBooking(@PathVariable Long bookingId) {
        var payments = paymentRepository.findByBookingId(bookingId);
        if (payments.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "No payment records found for booking #" + bookingId));
        }

        Payment primary = payments.get(0);
        for (Payment p : payments) {
            p.setPaymentStatus("REFUNDED");
            p.setClearanceStatus("REFUND_COMPLETED");
            p.setClearedAt(LocalDateTime.now());
            if (p.getTransactionReference() == null || !p.getTransactionReference().startsWith("RFND-")) {
                p.setTransactionReference("RFND-" + p.getId() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
            }
            paymentRepository.save(p);
        }

        try {
            Booking b = bookingRepository.findById(bookingId).orElse(null);
            if (b != null) {
                b.setStatus(Booking.Status.CANCELLED);
                b.setPaymentStatus("REFUNDED");
                bookingRepository.save(b);
            }
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Refund processed successfully for booking #" + bookingId,
                "paymentReference", primary.getPaymentReference() != null ? primary.getPaymentReference() : "REF-SH-" + bookingId
        ));
    }

    // Initiate 24h Refund window on a payment
    @PostMapping("/{id}/initiate-24h-refund")
    public ResponseEntity<?> initiate24hRefund(@PathVariable Long id) {
        Payment payment = paymentRepository.findById(id).orElse(null);
        if (payment == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Payment record #" + id + " not found."));
        }

        payment.setPaymentStatus("REFUND_INITIATED");
        payment.setClearanceStatus("REFUND_24H_ACTIVE");
        if (payment.getTransactionReference() == null || !payment.getTransactionReference().startsWith("RFND-")) {
            payment.setTransactionReference("RFND-24H-" + (payment.getBookingId() != null ? payment.getBookingId() : id) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        Payment updated = paymentRepository.save(payment);

        if (payment.getBookingId() != null) {
            try {
                Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
                if (booking != null) {
                    booking.setStatus(Booking.Status.CANCELLED);
                    booking.setPaymentStatus("REFUND_24H_ACTIVE");
                    bookingRepository.save(booking);
                }
            } catch (Exception ignored) {}
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "24-hour refund window initiated for payment #" + id,
                "payment", updated
        ));
    }

    private String renderDashboardHtml() {
        List<Payment> list = paymentRepository.findAllByOrderByIdDesc();
        BigDecimal totalVolume = BigDecimal.ZERO;
        long totalCount = list.size();
        long successCount = 0;
        long refundActiveCount = 0;
        long refundedCount = 0;
        BigDecimal refundedAmount = BigDecimal.ZERO;

        for (Payment p : list) {
            String status = p.getPaymentStatus() != null ? p.getPaymentStatus().toUpperCase() : "PENDING";
            String clearance = p.getClearanceStatus() != null ? p.getClearanceStatus().toUpperCase() : "";
            BigDecimal amt = p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO;

            if ("SUCCESS".equals(status)) {
                successCount++;
                totalVolume = totalVolume.add(amt);
            } else if ("REFUNDED".equals(status) || "REFUND_COMPLETED".equals(clearance)) {
                refundedCount++;
                refundedAmount = refundedAmount.add(amt);
            } else if (status.contains("REFUND") || clearance.contains("REFUND")) {
                refundActiveCount++;
            }
        }

        double successRate = totalCount > 0 ? ((double) (successCount + refundedCount) / totalCount) * 100 : 100.0;
        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

        StringBuilder rows = new StringBuilder();
        for (Payment p : list) {
            String status = p.getPaymentStatus() != null ? p.getPaymentStatus().toUpperCase() : "PENDING";
            String clearance = p.getClearanceStatus() != null ? p.getClearanceStatus().toUpperCase() : "";
            Long bId = p.getBookingId();
            String payer = p.getPayerName() != null ? escapeHtml(p.getPayerName()) : "Customer #" + (p.getCustomerId() != null ? p.getCustomerId() : "—");
            String payRef = p.getPaymentReference() != null ? escapeHtml(p.getPaymentReference()) : "REF-SH-" + p.getId();
            String txnRef = p.getTransactionReference() != null ? escapeHtml(p.getTransactionReference()) : "—";
            String method = p.getPaymentMethod() != null ? escapeHtml(p.getPaymentMethod()) : "ONLINE";
            BigDecimal amt = p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO;
            String createdStr = p.getCreatedAt() != null ? p.getCreatedAt().format(dtf) : "Recent";

            boolean isRefunded = "REFUNDED".equals(status) || "REFUND_COMPLETED".equals(clearance);
            boolean isRefundActive = status.contains("REFUND") || clearance.contains("24H") || clearance.contains("REFUND_24H_ACTIVE");

            String statusBadgeClass;
            String statusLabel;
            if (isRefunded) {
                statusBadgeClass = "badge-refunded";
                statusLabel = "REFUNDED";
            } else if (isRefundActive) {
                statusBadgeClass = "badge-refund-active";
                statusLabel = "REFUND ACTIVE (24H)";
            } else if ("SUCCESS".equals(status)) {
                statusBadgeClass = "badge-success";
                statusLabel = "SUCCESS";
            } else if ("FAILED".equals(status)) {
                statusBadgeClass = "badge-failed";
                statusLabel = "FAILED";
            } else {
                statusBadgeClass = "badge-pending";
                statusLabel = status;
            }

            // Refund SLA / Action column
            String refundCell;
            if (isRefunded) {
                refundCell = "<span class='sla-completed'>&#9989; Refund Settled<br><small class='sla-sub'>Completed within 24h</small></span>";
            } else if (isRefundActive) {
                refundCell = "<div class='sla-box active'>" +
                        "<span class='sla-tag'>&#9203; 24h Window Active</span>" +
                        "<button class='btn-action-refund' onclick='processRefund(" + p.getId() + ")'>Process Refund (24h)</button>" +
                        "</div>";
            } else if ("SUCCESS".equals(status)) {
                refundCell = "<button class='btn-action-initiate' onclick='initiateRefund(" + p.getId() + ")'>&#8617;&#65039; Issue 24h Refund</button>";
            } else {
                refundCell = "<span class='sla-na'>&mdash;</span>";
            }

            String methodIcon = "&#128179;";
            if (method.contains("UPI")) methodIcon = "&#9889;";
            else if (method.contains("QR")) methodIcon = "&#128241;";
            else if (method.contains("NET")) methodIcon = "&#127974;";
            else if (method.contains("CASH")) methodIcon = "&#128181;";
            else if (method.contains("CHEQUE")) methodIcon = "&#128221;";

            rows.append("<tr id='row-").append(p.getId()).append("'>")
                .append("<td class='col-id'><b>#PAY-").append(p.getId()).append("</b></td>")
                .append("<td class='col-booking'>").append(bId != null ? "<span class='booking-pill'>#" + bId + "</span>" : "<span class='text-muted'>&mdash;</span>").append("</td>")
                .append("<td class='col-payer'><strong>").append(payer).append("</strong><br><small class='text-muted'>Cust ID: ").append(p.getCustomerId() != null ? p.getCustomerId() : "—").append("</small></td>")
                .append("<td class='col-ref'>")
                .append("<code class='ref-code' id='ref-").append(p.getId()).append("'>").append(payRef).append("</code> ")
                .append("<button class='btn-copy' title='Copy Payment Reference ID' onclick='copyRef(\"").append(payRef).append("\")'>&#128203;</button>")
                .append("</td>")
                .append("<td class='col-txn'><code class='txn-code'>").append(txnRef).append("</code></td>")
                .append("<td class='col-method'><span class='method-pill'>").append(methodIcon).append(" ").append(method).append("</span></td>")
                .append("<td class='col-amount'><strong>&#8377;").append(amt.setScale(2).toPlainString()).append("</strong></td>")
                .append("<td class='col-status'><span class='status-badge ").append(statusBadgeClass).append("'>").append(statusLabel).append("</span></td>")
                .append("<td class='col-refund' id='refund-cell-").append(p.getId()).append("'>").append(refundCell).append("</td>")
                .append("<td class='col-time'><small>").append(createdStr).append("</small></td>")
                .append("</tr>");
        }

        return "<!DOCTYPE html>\n" +
"<html lang='en'>\n" +
"<head>\n" +
"  <meta charset='UTF-8'>\n" +
"  <meta name='viewport' content='width=device-width, initial-scale=1.0'>\n" +
"  <title>SportsHub PayFlow™ Gateway Dashboard</title>\n" +
"  <link rel='preconnect' href='https://fonts.googleapis.com'>\n" +
"  <link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>\n" +
"  <link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap' rel='stylesheet'>\n" +
"  <style>\n" +
"    :root {\n" +
"      --primary: #4f46e5;\n" +
"      --primary-dark: #3730a3;\n" +
"      --primary-light: #eef2ff;\n" +
"      --success: #10b981;\n" +
"      --success-light: #ecfdf5;\n" +
"      --warning: #f59e0b;\n" +
"      --warning-light: #fffbeb;\n" +
"      --danger: #ef4444;\n" +
"      --slate-900: #0f172a;\n" +
"      --slate-800: #1e293b;\n" +
"      --slate-700: #334155;\n" +
"      --slate-600: #475569;\n" +
"      --slate-200: #e2e8f0;\n" +
"      --slate-100: #f1f5f9;\n" +
"      --slate-50: #f8fafc;\n" +
"      --white: #ffffff;\n" +
"    }\n" +
"    * { box-sizing: border-box; margin: 0; padding: 0; }\n" +
"    body {\n" +
"      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;\n" +
"      background: #f8fafc;\n" +
"      color: var(--slate-900);\n" +
"      line-height: 1.5;\n" +
"      -webkit-font-smoothing: antialiased;\n" +
"    }\n" +
"    /* Top Nav */\n" +
"    .top-navbar {\n" +
"      background: var(--slate-900);\n" +
"      color: var(--white);\n" +
"      padding: 16px 32px;\n" +
"      display: flex;\n" +
"      justify-content: space-between;\n" +
"      align-items: center;\n" +
"      border-bottom: 1px solid var(--slate-800);\n" +
"      position: sticky;\n" +
"      top: 0;\n" +
"      z-index: 50;\n" +
"      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);\n" +
"    }\n" +
"    .nav-brand {\n" +
"      display: flex;\n" +
"      align-items: center;\n" +
"      gap: 12px;\n" +
"    }\n" +
"    .brand-icon {\n" +
"      font-size: 26px;\n" +
"      background: linear-gradient(135deg, #6366f1, #3b82f6);\n" +
"      border-radius: 10px;\n" +
"      padding: 6px 10px;\n" +
"      display: inline-block;\n" +
"    }\n" +
"    .brand-title {\n" +
"      font-size: 19px;\n" +
"      font-weight: 700;\n" +
"      letter-spacing: -0.02em;\n" +
"      color: var(--white);\n" +
"    }\n" +
"    .brand-subtitle {\n" +
"      font-size: 12px;\n" +
"      color: #94a3b8;\n" +
"    }\n" +
"    .nav-actions {\n" +
"      display: flex;\n" +
"      align-items: center;\n" +
"      gap: 12px;\n" +
"    }\n" +
"    .live-status-pill {\n" +
"      background: rgba(16, 185, 129, 0.15);\n" +
"      color: #34d399;\n" +
"      border: 1px solid rgba(16, 185, 129, 0.3);\n" +
"      padding: 6px 14px;\n" +
"      border-radius: 9999px;\n" +
"      font-size: 12px;\n" +
"      font-weight: 600;\n" +
"      display: flex;\n" +
"      align-items: center;\n" +
"      gap: 8px;\n" +
"    }\n" +
"    .pulse-dot {\n" +
"      width: 8px;\n" +
"      height: 8px;\n" +
"      background: #34d399;\n" +
"      border-radius: 50%;\n" +
"      box-shadow: 0 0 10px #34d399;\n" +
"      animation: pulse 2s infinite;\n" +
"    }\n" +
"    @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.2); } }\n" +
"    .nav-btn {\n" +
"      background: rgba(255, 255, 255, 0.08);\n" +
"      color: var(--white);\n" +
"      border: 1px solid rgba(255, 255, 255, 0.15);\n" +
"      padding: 8px 16px;\n" +
"      border-radius: 8px;\n" +
"      font-size: 13px;\n" +
"      font-weight: 600;\n" +
"      text-decoration: none;\n" +
"      cursor: pointer;\n" +
"      transition: all 0.2s;\n" +
"      display: inline-flex;\n" +
"      align-items: center;\n" +
"      gap: 6px;\n" +
"    }\n" +
"    .nav-btn:hover { background: rgba(255, 255, 255, 0.16); border-color: rgba(255, 255, 255, 0.3); color: var(--white); }\n" +
"    .nav-btn.primary-nav {\n" +
"      background: linear-gradient(135deg, #4f46e5, #4338ca);\n" +
"      border-color: #6366f1;\n" +
"      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);\n" +
"    }\n" +
"    .nav-btn.primary-nav:hover { background: #3730a3; }\n" +
"\n" +
"    /* Main Container */\n" +
"    .dashboard-container {\n" +
"      max-width: 1440px;\n" +
"      margin: 0 auto;\n" +
"      padding: 28px 32px;\n" +
"    }\n" +
"    /* Header section */\n" +
"    .page-header {\n" +
"      display: flex;\n" +
"      justify-content: space-between;\n" +
"      align-items: flex-end;\n" +
"      margin-bottom: 24px;\n" +
"    }\n" +
"    .page-title {\n" +
"      font-size: 26px;\n" +
"      font-weight: 800;\n" +
"      letter-spacing: -0.03em;\n" +
"      color: var(--slate-900);\n" +
"    }\n" +
"    .page-subtitle {\n" +
"      font-size: 14px;\n" +
"      color: var(--slate-600);\n" +
"      margin-top: 4px;\n" +
"    }\n" +
"\n" +
"    /* KPI Metrics Cards */\n" +
"    .kpi-grid {\n" +
"      display: grid;\n" +
"      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n" +
"      gap: 20px;\n" +
"      margin-bottom: 28px;\n" +
"    }\n" +
"    .kpi-card {\n" +
"      background: var(--white);\n" +
"      border: 1px solid var(--slate-200);\n" +
"      border-radius: 14px;\n" +
"      padding: 22px 24px;\n" +
"      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);\n" +
"      display: flex;\n" +
"      flex-direction: column;\n" +
"      position: relative;\n" +
"      overflow: hidden;\n" +
"      transition: transform 0.2s, box-shadow 0.2s;\n" +
"    }\n" +
"    .kpi-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08); }\n" +
"    .kpi-card::before {\n" +
"      content: '';\n" +
"      position: absolute;\n" +
"      top: 0;\n" +
"      left: 0;\n" +
"      right: 0;\n" +
"      height: 4px;\n" +
"    }\n" +
"    .kpi-card.blue::before { background: linear-gradient(90deg, #3b82f6, #6366f1); }\n" +
"    .kpi-card.green::before { background: linear-gradient(90deg, #10b981, #059669); }\n" +
"    .kpi-card.amber::before { background: linear-gradient(90deg, #f59e0b, #d97706); }\n" +
"    .kpi-card.purple::before { background: linear-gradient(90deg, #8b5cf6, #ec4899); }\n" +
"    .kpi-header {\n" +
"      display: flex;\n" +
"      justify-content: space-between;\n" +
"      align-items: center;\n" +
"      margin-bottom: 12px;\n" +
"    }\n" +
"    .kpi-label {\n" +
"      font-size: 13px;\n" +
"      font-weight: 600;\n" +
"      text-transform: uppercase;\n" +
"      letter-spacing: 0.05em;\n" +
"      color: var(--slate-600);\n" +
"    }\n" +
"    .kpi-icon {\n" +
"      font-size: 20px;\n" +
"    }\n" +
"    .kpi-value {\n" +
"      font-size: 30px;\n" +
"      font-weight: 800;\n" +
"      letter-spacing: -0.03em;\n" +
"      color: var(--slate-900);\n" +
"    }\n" +
"    .kpi-meta {\n" +
"      font-size: 12px;\n" +
"      color: var(--slate-600);\n" +
"      margin-top: 6px;\n" +
"      display: flex;\n" +
"      align-items: center;\n" +
"      gap: 6px;\n" +
"    }\n" +
"    .kpi-badge-pill {\n" +
"      font-size: 11px;\n" +
"      font-weight: 700;\n" +
"      padding: 2px 8px;\n" +
"      border-radius: 9999px;\n" +
"      background: #ecfdf5;\n" +
"      color: #059669;\n" +
"    }\n" +
"\n" +
"    /* Control Bar: Search & Filters */\n" +
"    .control-panel {\n" +
"      background: var(--white);\n" +
"      border: 1px solid var(--slate-200);\n" +
"      border-radius: 12px;\n" +
"      padding: 16px 20px;\n" +
"      margin-bottom: 20px;\n" +
"      display: flex;\n" +
"      justify-content: space-between;\n" +
"      align-items: center;\n" +
"      gap: 16px;\n" +
"      flex-wrap: wrap;\n" +
"    }\n" +
"    .filter-tabs {\n" +
"      display: flex;\n" +
"      gap: 8px;\n" +
"      flex-wrap: wrap;\n" +
"    }\n" +
"    .filter-btn {\n" +
"      background: var(--slate-50);\n" +
"      border: 1px solid var(--slate-200);\n" +
"      color: var(--slate-700);\n" +
"      padding: 7px 14px;\n" +
"      border-radius: 8px;\n" +
"      font-size: 13px;\n" +
"      font-weight: 600;\n" +
"      cursor: pointer;\n" +
"      transition: all 0.15s;\n" +
"    }\n" +
"    .filter-btn:hover { background: var(--slate-100); border-color: var(--slate-300); }\n" +
"    .filter-btn.active {\n" +
"      background: var(--primary);\n" +
"      border-color: var(--primary);\n" +
"      color: var(--white);\n" +
"    }\n" +
"    .search-box {\n" +
"      position: relative;\n" +
"      min-width: 320px;\n" +
"    }\n" +
"    .search-input {\n" +
"      width: 100%;\n" +
"      padding: 9px 14px 9px 36px;\n" +
"      border: 1px solid var(--slate-200);\n" +
"      border-radius: 8px;\n" +
"      font-size: 13px;\n" +
"      background: var(--slate-50);\n" +
"      transition: all 0.2s;\n" +
"    }\n" +
"    .search-input:focus {\n" +
"      outline: none;\n" +
"      border-color: var(--primary);\n" +
"      background: var(--white);\n" +
"      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);\n" +
"    }\n" +
"    .search-icon {\n" +
"      position: absolute;\n" +
"      left: 12px;\n" +
"      top: 50%;\n" +
"      transform: translateY(-50%);\n" +
"      font-size: 14px;\n" +
"      color: var(--slate-600);\n" +
"    }\n" +
"\n" +
"    /* Table Container */\n" +
"    .table-container {\n" +
"      background: var(--white);\n" +
"      border: 1px solid var(--slate-200);\n" +
"      border-radius: 14px;\n" +
"      overflow: hidden;\n" +
"      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);\n" +
"    }\n" +
"    .table-responsive {\n" +
"      width: 100%;\n" +
"      overflow-x: auto;\n" +
"    }\n" +
"    table {\n" +
"      width: 100%;\n" +
"      border-collapse: collapse;\n" +
"      text-align: left;\n" +
"      font-size: 13px;\n" +
"    }\n" +
"    th {\n" +
"      background: var(--slate-50);\n" +
"      color: var(--slate-600);\n" +
"      font-weight: 700;\n" +
"      font-size: 11px;\n" +
"      text-transform: uppercase;\n" +
"      letter-spacing: 0.05em;\n" +
"      padding: 14px 18px;\n" +
"      border-bottom: 1px solid var(--slate-200);\n" +
"      white-space: nowrap;\n" +
"    }\n" +
"    td {\n" +
"      padding: 14px 18px;\n" +
"      border-bottom: 1px solid var(--slate-200);\n" +
"      vertical-align: middle;\n" +
"      color: var(--slate-800);\n" +
"    }\n" +
"    tr:last-child td { border-bottom: none; }\n" +
"    tr:hover td { background: #fdfdfe; }\n" +
"\n" +
"    /* Badges & Pills */\n" +
"    .booking-pill {\n" +
"      background: #e0e7ff;\n" +
"      color: #3730a3;\n" +
"      font-weight: 700;\n" +
"      font-size: 12px;\n" +
"      padding: 4px 10px;\n" +
"      border-radius: 6px;\n" +
"      display: inline-block;\n" +
"    }\n" +
"    .ref-code, .txn-code {\n" +
"      font-family: 'JetBrains Mono', monospace;\n" +
"      font-size: 12px;\n" +
"      background: var(--slate-100);\n" +
"      padding: 3px 8px;\n" +
"      border-radius: 6px;\n" +
"      color: #0f172a;\n" +
"      font-weight: 600;\n" +
"      display: inline-block;\n" +
"      max-width: 190px;\n" +
"      overflow: hidden;\n" +
"      text-overflow: ellipsis;\n" +
"      white-space: nowrap;\n" +
"      vertical-align: middle;\n" +
"    }\n" +
"    .btn-copy {\n" +
"      background: none;\n" +
"      border: none;\n" +
"      cursor: pointer;\n" +
"      font-size: 14px;\n" +
"      padding: 2px 4px;\n" +
"      border-radius: 4px;\n" +
"      opacity: 0.7;\n" +
"      transition: opacity 0.2s;\n" +
"    }\n" +
"    .btn-copy:hover { opacity: 1; background: var(--slate-200); }\n" +
"    .method-pill {\n" +
"      background: var(--slate-100);\n" +
"      border: 1px solid var(--slate-200);\n" +
"      padding: 4px 10px;\n" +
"      border-radius: 20px;\n" +
"      font-size: 11px;\n" +
"      font-weight: 700;\n" +
"      color: var(--slate-700);\n" +
"      display: inline-flex;\n" +
"      align-items: center;\n" +
"      gap: 4px;\n" +
"      white-space: nowrap;\n" +
"    }\n" +
"    .status-badge {\n" +
"      padding: 4px 10px;\n" +
"      border-radius: 9999px;\n" +
"      font-size: 11px;\n" +
"      font-weight: 700;\n" +
"      letter-spacing: 0.02em;\n" +
"      display: inline-block;\n" +
"      white-space: nowrap;\n" +
"    }\n" +
"    .badge-success { background: #d1fae5; color: #065f46; }\n" +
"    .badge-pending { background: #f1f5f9; color: #475569; }\n" +
"    .badge-refund-active { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }\n" +
"    .badge-refunded { background: #ede9fe; color: #5b21b6; border: 1px solid #ddd6fe; }\n" +
"    .badge-failed { background: #fee2e2; color: #991b1b; }\n" +
"\n" +
"    /* SLA & Refund Action Cell */\n" +
"    .sla-box.active {\n" +
"      display: flex;\n" +
"      flex-direction: column;\n" +
"      gap: 6px;\n" +
"    }\n" +
"    .sla-tag {\n" +
"      font-size: 11px;\n" +
"      font-weight: 700;\n" +
"      color: #b45309;\n" +
"      display: inline-flex;\n" +
"      align-items: center;\n" +
"      gap: 4px;\n" +
"    }\n" +
"    .btn-action-refund {\n" +
"      background: linear-gradient(135deg, #f59e0b, #d97706);\n" +
"      color: var(--white);\n" +
"      border: none;\n" +
"      border-radius: 6px;\n" +
"      padding: 6px 12px;\n" +
"      font-size: 12px;\n" +
"      font-weight: 700;\n" +
"      cursor: pointer;\n" +
"      transition: all 0.2s;\n" +
"      box-shadow: 0 2px 4px rgba(217, 119, 6, 0.2);\n" +
"    }\n" +
"    .btn-action-refund:hover { background: #b45309; transform: translateY(-1px); }\n" +
"    .btn-action-initiate {\n" +
"      background: var(--white);\n" +
"      color: var(--slate-700);\n" +
"      border: 1px solid var(--slate-300);\n" +
"      border-radius: 6px;\n" +
"      padding: 5px 10px;\n" +
"      font-size: 11px;\n" +
"      font-weight: 600;\n" +
"      cursor: pointer;\n" +
"      transition: all 0.15s;\n" +
"    }\n" +
"    .btn-action-initiate:hover { background: #fff1f2; border-color: #fda4af; color: #e11d48; }\n" +
"    .sla-completed {\n" +
"      font-size: 12px;\n" +
"      font-weight: 700;\n" +
"      color: #059669;\n" +
"      display: inline-block;\n" +
"    }\n" +
"    .sla-sub {\n" +
"      font-size: 10px;\n" +
"      color: #64748b;\n" +
"      font-weight: 500;\n" +
"      display: block;\n" +
"    }\n" +
"    .sla-na { color: #94a3b8; }\n" +
"\n" +
"    /* Toast Alert */\n" +
"    .toast-container {\n" +
"      position: fixed;\n" +
"      bottom: 24px;\n" +
"      right: 24px;\n" +
"      z-index: 1000;\n" +
"      display: flex;\n" +
"      flex-direction: column;\n" +
"      gap: 10px;\n" +
"    }\n" +
"    .toast {\n" +
"      background: var(--slate-900);\n" +
"      color: var(--white);\n" +
"      padding: 14px 20px;\n" +
"      border-radius: 10px;\n" +
"      font-size: 13px;\n" +
"      font-weight: 600;\n" +
"      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);\n" +
"      display: flex;\n" +
"      align-items: center;\n" +
"      gap: 12px;\n" +
"      border-left: 4px solid var(--success);\n" +
"      animation: slideIn 0.3s ease-out;\n" +
"    }\n" +
"    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }\n" +
"  </style>\n" +
"</head>\n" +
"<body>\n" +
"\n" +
"  <!-- Top Navbar -->\n" +
"  <nav class='top-navbar'>\n" +
"    <div class='nav-brand'>\n" +
"      <span class='brand-icon'>&#9889;</span>\n" +
"      <div>\n" +
"        <div class='brand-title'>SportsHub PayFlow™ Gateway</div>\n" +
"        <div class='brand-subtitle'>High-Performance Payment Processing &amp; 24-Hour Automated Refund Processing</div>\n" +
"      </div>\n" +
"    </div>\n" +
"    <div class='nav-actions'>\n" +
"      <div class='live-status-pill'>\n" +
"        <span class='pulse-dot'></span>\n" +
"        <span>ENGINE OPERATIONAL (IST)</span>\n" +
"      </div>\n" +
"      <button class='nav-btn' onclick='location.reload()'>&#128260; Refresh Data</button>\n" +
"      <a class='nav-btn primary-nav' href='http://localhost:5173' target='_blank'>&#127903; Open SportsHub App (5173) &nearr;</a>\n" +
"    </div>\n" +
"  </nav>\n" +
"\n" +
"  <!-- Dashboard Container -->\n" +
"  <main class='dashboard-container'>\n" +
"    <header class='page-header'>\n" +
"      <div>\n" +
"        <h1 class='page-title'>Payment Gateway Transactions &amp; Refunds</h1>\n" +
"        <p class='page-subtitle'>Real-time ledger of verified charges, customer payment reference IDs, and 24-hour cancellation refund processing.</p>\n" +
"      </div>\n" +
"    </header>\n" +
"\n" +
"    <!-- KPI Analytics Grid -->\n" +
"    <section class='kpi-grid'>\n" +
"      <div class='kpi-card blue'>\n" +
"        <div class='kpi-header'>\n" +
"          <span class='kpi-label'>Total Volume Processed</span>\n" +
"          <span class='kpi-icon'>&#128179;</span>\n" +
"        </div>\n" +
"        <div class='kpi-value'>&#8377;" + totalVolume.setScale(2).toPlainString() + "</div>\n" +
"        <div class='kpi-meta'><span class='kpi-badge-pill'>Verified Clean</span> Across " + successCount + " transactions</div>\n" +
"      </div>\n" +
"\n" +
"      <div class='kpi-card green'>\n" +
"        <div class='kpi-header'>\n" +
"          <span class='kpi-label'>Success Rate</span>\n" +
"          <span class='kpi-icon'>&#128200;</span>\n" +
"        </div>\n" +
"        <div class='kpi-value'>" + String.format("%.1f", successRate) + "%</div>\n" +
"        <div class='kpi-meta'>" + totalCount + " total transactions recorded</div>\n" +
"      </div>\n" +
"\n" +
"      <div class='kpi-card amber'>\n" +
"        <div class='kpi-header'>\n" +
"          <span class='kpi-label'>24h Refund Window Active</span>\n" +
"          <span class='kpi-icon'>&#9203;</span>\n" +
"        </div>\n" +
"        <div class='kpi-value'>" + refundActiveCount + "</div>\n" +
"        <div class='kpi-meta'>Cancellation refunds eligible within 24 hours</div>\n" +
"      </div>\n" +
"\n" +
"      <div class='kpi-card purple'>\n" +
"        <div class='kpi-header'>\n" +
"          <span class='kpi-label'>Refunds Settled</span>\n" +
"          <span class='kpi-icon'>&#8617;&#65039;</span>\n" +
"        </div>\n" +
"        <div class='kpi-value'>" + refundedCount + "</div>\n" +
"        <div class='kpi-meta'>&#8377;" + refundedAmount.setScale(2).toPlainString() + " credited back to customers</div>\n" +
"      </div>\n" +
"    </section>\n" +
"\n" +
"    <!-- Controls: Filter Tabs & Search -->\n" +
"    <section class='control-panel'>\n" +
"      <div class='filter-tabs'>\n" +
"        <button class='filter-btn active' onclick='filterStatus(\"ALL\", this)'>All Transactions (" + totalCount + ")</button>\n" +
"        <button class='filter-btn' onclick='filterStatus(\"SUCCESS\", this)'>Success (" + successCount + ")</button>\n" +
"        <button class='filter-btn' onclick='filterStatus(\"REFUND_ACTIVE\", this)'>24h Refund Window (" + refundActiveCount + ")</button>\n" +
"        <button class='filter-btn' onclick='filterStatus(\"REFUNDED\", this)'>Refunded (" + refundedCount + ")</button>\n" +
"      </div>\n" +
"      <div class='search-box'>\n" +
"        <span class='search-icon'>&#128269;</span>\n" +
"        <input type='text' id='search-input' class='search-input' placeholder='Search Ref ID, Booking #, Payer, Method...' onkeyup='searchTable()'>\n" +
"      </div>\n" +
"    </section>\n" +
"\n" +
"    <!-- Transactions Table -->\n" +
"    <section class='table-container'>\n" +
"      <div class='table-responsive'>\n" +
"        <table id='payments-table'>\n" +
"          <thead>\n" +
"            <tr>\n" +
"              <th>Payment ID</th>\n" +
"              <th>Booking ID</th>\n" +
"              <th>Payer / Customer</th>\n" +
"              <th>Payment Reference ID</th>\n" +
"              <th>Transaction Ref</th>\n" +
"              <th>Method</th>\n" +
"              <th>Amount</th>\n" +
"              <th>Status</th>\n" +
"              <th>24h Refund &amp; Action</th>\n" +
"              <th>Timestamp</th>\n" +
"            </tr>\n" +
"          </thead>\n" +
"          <tbody>\n" +
              rows.toString() +
"          </tbody>\n" +
"        </table>\n" +
"      </div>\n" +
"    </section>\n" +
"  </main>\n" +
"\n" +
"  <!-- Toast container -->\n" +
"  <div class='toast-container' id='toast-container'></div>\n" +
"\n" +
"  <script>\n" +
"    function showToast(msg, isSuccess = true) {\n" +
"      const tc = document.getElementById('toast-container');\n" +
"      const t = document.createElement('div');\n" +
"      t.className = 'toast';\n" +
"      t.innerHTML = (isSuccess ? '&#9989; ' : '&#9888;&#65039; ') + msg;\n" +
"      tc.appendChild(t);\n" +
"      setTimeout(() => {\n" +
"        t.style.opacity = '0';\n" +
"        t.style.transition = 'opacity 0.5s';\n" +
"        setTimeout(() => t.remove(), 500);\n" +
"      }, 3500);\n" +
"    }\n" +
"\n" +
"    function copyRef(val) {\n" +
"      navigator.clipboard.writeText(val).then(() => {\n" +
"        showToast('Payment Reference ID copied: ' + val);\n" +
"      }).catch(() => {\n" +
"        showToast('Ref ID: ' + val);\n" +
"      });\n" +
"    }\n" +
"\n" +
"    async function processRefund(id) {\n" +
"      if (!confirm('Process refund for payment #' + id + ' within the 24-hour refund window?')) return;\n" +
"      try {\n" +
"        const res = await fetch('/api/payments/' + id + '/refund', { method: 'POST' });\n" +
"        const data = await res.json();\n" +
"        if (res.ok) {\n" +
"          showToast(data.message || 'Refund successfully processed!');\n" +
"          const cell = document.getElementById('refund-cell-' + id);\n" +
"          if (cell) {\n" +
"            cell.innerHTML = '<span class=\"sla-completed\">&#9989; Refund Settled<br><small class=\"sla-sub\">Completed within 24h</small></span>';\n" +
"          }\n" +
"          const row = document.getElementById('row-' + id);\n" +
"          if (row) {\n" +
"            const badge = row.querySelector('.status-badge');\n" +
"            if (badge) {\n" +
"              badge.className = 'status-badge badge-refunded';\n" +
"              badge.textContent = 'REFUNDED';\n" +
"            }\n" +
"          }\n" +
"        } else {\n" +
"          showToast(data.message || 'Refund failed.', false);\n" +
"        }\n" +
"      } catch (err) {\n" +
"        showToast('Error processing refund.', false);\n" +
"      }\n" +
"    }\n" +
"\n" +
"    async function initiateRefund(id) {\n" +
"      if (!confirm('Initiate 24-hour refund window for payment #' + id + '?')) return;\n" +
"      try {\n" +
"        const res = await fetch('/api/payments/' + id + '/initiate-24h-refund', { method: 'POST' });\n" +
"        const data = await res.json();\n" +
"        if (res.ok) {\n" +
"          showToast(data.message || '24-hour refund window initiated.');\n" +
"          const cell = document.getElementById('refund-cell-' + id);\n" +
"          if (cell) {\n" +
"            cell.innerHTML = '<div class=\"sla-box active\"><span class=\"sla-tag\">&#9203; 24h Window Active</span><button class=\"btn-action-refund\" onclick=\"processRefund(' + id + ')\">Process Refund (24h)</button></div>';\n" +
"          }\n" +
"          const row = document.getElementById('row-' + id);\n" +
"          if (row) {\n" +
"            const badge = row.querySelector('.status-badge');\n" +
"            if (badge) {\n" +
"              badge.className = 'status-badge badge-refund-active';\n" +
"              badge.textContent = 'REFUND ACTIVE (24H)';\n" +
"            }\n" +
"          }\n" +
"        } else {\n" +
"          showToast(data.message || 'Failed to initiate refund.', false);\n" +
"        }\n" +
"      } catch (err) {\n" +
"        showToast('Error communicating with payment gateway.', false);\n" +
"      }\n" +
"    }\n" +
"\n" +
"    function searchTable() {\n" +
"      const query = document.getElementById('search-input').value.toLowerCase().trim();\n" +
"      const rows = document.querySelectorAll('#payments-table tbody tr');\n" +
"      rows.forEach(r => {\n" +
"        const text = r.textContent.toLowerCase();\n" +
"        r.style.display = text.includes(query) ? '' : 'none';\n" +
"      });\n" +
"    }\n" +
"\n" +
"    function filterStatus(status, btn) {\n" +
"      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));\n" +
"      btn.classList.add('active');\n" +
"      const rows = document.querySelectorAll('#payments-table tbody tr');\n" +
"      rows.forEach(r => {\n" +
"        const badge = r.querySelector('.status-badge');\n" +
"        const badgeText = badge ? badge.textContent.trim() : '';\n" +
"        if (status === 'ALL') {\n" +
"          r.style.display = '';\n" +
"        } else if (status === 'SUCCESS') {\n" +
"          r.style.display = badgeText === 'SUCCESS' ? '' : 'none';\n" +
"        } else if (status === 'REFUND_ACTIVE') {\n" +
"          r.style.display = badgeText.includes('REFUND ACTIVE') ? '' : 'none';\n" +
"        } else if (status === 'REFUNDED') {\n" +
"          r.style.display = badgeText === 'REFUNDED' ? '' : 'none';\n" +
"        }\n" +
"      });\n" +
"    }\n" +
"  </script>\n" +
"</body>\n" +
"</html>";
    }

    private String escapeHtml(String str) {
        if (str == null) return "";
        return str.replace("&", "&amp;")
                  .replace("<", "&lt;")
                  .replace(">", "&gt;")
                  .replace("\"", "&quot;")
                  .replace("'", "&#39;");
    }
}
