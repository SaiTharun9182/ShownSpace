package com.payment.gateway;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.payment.gateway.dto.*;
import com.payment.gateway.entity.BookingOrder;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.repository.BookingOrderRepository;
import com.payment.gateway.repository.PaymentRepository;
import com.payment.gateway.service.BookingPaymentService;
import com.payment.gateway.service.RazorpayService;

@SpringBootTest
@Transactional
class PaymentIntegrationTests {

    @Autowired
    private BookingPaymentService bookingPaymentService;

    @Autowired
    private RazorpayService razorpayService;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private BookingOrderRepository bookingOrderRepository;

    @Test
    void contextLoads() {
        assertNotNull(bookingPaymentService);
        assertNotNull(razorpayService);
    }

    @Test
    @DisplayName("Create Order: Authoritative server price recalculation rejects client tampering")
    void testCreateOrder_AuthoritativePriceCalculation() {
        CreateOrderRequest req = new CreateOrderRequest();
        req.setEventId("evt-hyd-01"); // Sunburn: tier-early-ga is 1499
        req.setTicketTierId("tier-early-ga");
        req.setQuantity(2);
        // Client maliciously claims price is 100 instead of 1499
        req.setDeclaredPrice(new BigDecimal("100"));
        req.setAttendeeName("Veera Reddy");
        req.setAttendeeEmail("veera.test@ziniworld.com");
        req.setAttendeePhone("9876543210");
        req.setAttendeeCity("Hyderabad");

        CreateOrderResponse res = bookingPaymentService.createOrder(req);

        assertNotNull(res);
        assertNotNull(res.getRazorpayOrderId());
        assertEquals("INR", res.getCurrency());
        assertEquals("ZW-EVT-", res.getBookingReference().substring(0, 7));

        // Subtotal must be 1499 * 2 = 2998 (NOT client's 100 * 2 = 200)
        assertEquals(new BigDecimal("2998"), res.getSubtotal());
        // Fee = 4% of 2998 = 120
        assertEquals(new BigDecimal("120"), res.getConvenienceFee());
        // GST = 18% of 120 = 22
        assertEquals(new BigDecimal("22"), res.getGst());
        // Grand total = 2998 + 120 + 22 = 3140
        assertEquals(new BigDecimal("3140"), res.getGrandTotal());
        assertEquals(314000L, res.getAmountInPaise());

        // Check payment record created with status PENDING
        Payment payment = paymentRepository.findById(res.getInternalPaymentId()).orElse(null);
        assertNotNull(payment);
        assertEquals("PENDING", payment.getPaymentStatus());
        assertEquals("PENDING", payment.getVerificationStatus());
        assertEquals(new BigDecimal("3140"), payment.getAmount());

        // Check booking order created with status PENDING
        BookingOrder booking = bookingOrderRepository.findByBookingReference(res.getBookingReference()).orElse(null);
        assertNotNull(booking);
        assertEquals("PENDING", booking.getBookingStatus());
    }

    @Test
    @DisplayName("Verify Payment: Valid HMAC-SHA256 signature confirms booking and issues receipt")
    void testVerifyPayment_ValidSignature_ConfirmsBooking() {
        CreateOrderRequest req = new CreateOrderRequest();
        req.setEventId("evt-hyd-02"); // Zakir Khan: tier-balcony is 999
        req.setTicketTierId("tier-balcony");
        req.setQuantity(1);
        req.setAttendeeName("Ananya Sharma");
        req.setAttendeeEmail("ananya.test@ziniworld.com");
        req.setAttendeePhone("9876543211");

        CreateOrderResponse orderRes = bookingPaymentService.createOrder(req);

        // Generate valid signature using test secret
        String testPaymentId = "pay_test_" + System.currentTimeMillis();
        String validSig = razorpayService.generateTestSignature(orderRes.getRazorpayOrderId(), testPaymentId);

        VerifyPaymentRequest verifyReq = new VerifyPaymentRequest();
        verifyReq.setPaymentId(orderRes.getInternalPaymentId());
        verifyReq.setRazorpayOrderId(orderRes.getRazorpayOrderId());
        verifyReq.setRazorpayPaymentId(testPaymentId);
        verifyReq.setRazorpaySignature(validSig);
        verifyReq.setBookingReference(orderRes.getBookingReference());

        VerifyPaymentResponse verifyRes = bookingPaymentService.verifyPayment(verifyReq);

        assertTrue(verifyRes.isVerified());
        assertEquals("CONFIRMED", verifyRes.getBookingStatus());
        assertEquals("SUCCESS", verifyRes.getPaymentStatus());
        assertEquals("VERIFIED", verifyRes.getVerificationStatus());
        assertEquals(testPaymentId, verifyRes.getProviderPaymentId());
        assertNotNull(verifyRes.getReceiptNumber());

        // Check DB state consistency
        Payment payment = paymentRepository.findById(orderRes.getInternalPaymentId()).orElse(null);
        assertNotNull(payment);
        assertEquals("SUCCESS", payment.getPaymentStatus());
        assertEquals("VERIFIED", payment.getVerificationStatus());
        assertEquals(testPaymentId, payment.getProviderPaymentId());

        BookingOrder booking = bookingOrderRepository.findByBookingReference(orderRes.getBookingReference()).orElse(null);
        assertNotNull(booking);
        assertEquals("CONFIRMED", booking.getBookingStatus());
    }

    @Test
    @DisplayName("Verify Payment: Tampered signature is rejected and marks payment TAMPERED/FAILED")
    void testVerifyPayment_TamperedSignature_Fails() {
        CreateOrderRequest req = new CreateOrderRequest();
        req.setEventId("evt-hyd-07");
        req.setTicketTierId("tier-ga");
        req.setQuantity(1);
        req.setAttendeeName("Priya Das");
        req.setAttendeeEmail("priya.test@ziniworld.com");
        req.setAttendeePhone("9876543212");

        CreateOrderResponse orderRes = bookingPaymentService.createOrder(req);

        VerifyPaymentRequest verifyReq = new VerifyPaymentRequest();
        verifyReq.setPaymentId(orderRes.getInternalPaymentId());
        verifyReq.setRazorpayOrderId(orderRes.getRazorpayOrderId());
        verifyReq.setRazorpayPaymentId("pay_fake_9999");
        verifyReq.setRazorpaySignature("invalid_tampered_signature_12345");
        verifyReq.setBookingReference(orderRes.getBookingReference());

        // Must throw IllegalArgumentException
        assertThrows(IllegalArgumentException.class, () -> {
            bookingPaymentService.verifyPayment(verifyReq);
        });

        Payment payment = paymentRepository.findById(orderRes.getInternalPaymentId()).orElse(null);
        assertNotNull(payment);
        assertEquals("FAILED", payment.getPaymentStatus());
        assertEquals("TAMPERED", payment.getVerificationStatus());

        BookingOrder booking = bookingOrderRepository.findByBookingReference(orderRes.getBookingReference()).orElse(null);
        assertNotNull(booking);
        assertNotEquals("CONFIRMED", booking.getBookingStatus());
    }

    @Test
    @DisplayName("Idempotency: Re-submitting payment verification returns existing confirmation without duplicate")
    void testVerifyPayment_Idempotency() {
        CreateOrderRequest req = new CreateOrderRequest();
        req.setEventId("evt-hyd-11");
        req.setTicketTierId("tier-deck-chair");
        req.setQuantity(1);
        req.setAttendeeName("Rohan Mehta");
        req.setAttendeeEmail("rohan.test@ziniworld.com");
        req.setAttendeePhone("9876543213");

        CreateOrderResponse orderRes = bookingPaymentService.createOrder(req);

        String paymentId = "pay_idem_" + System.currentTimeMillis();
        String sig = razorpayService.generateTestSignature(orderRes.getRazorpayOrderId(), paymentId);

        VerifyPaymentRequest verifyReq = new VerifyPaymentRequest();
        verifyReq.setPaymentId(orderRes.getInternalPaymentId());
        verifyReq.setRazorpayOrderId(orderRes.getRazorpayOrderId());
        verifyReq.setRazorpayPaymentId(paymentId);
        verifyReq.setRazorpaySignature(sig);
        verifyReq.setBookingReference(orderRes.getBookingReference());

        VerifyPaymentResponse first = bookingPaymentService.verifyPayment(verifyReq);
        VerifyPaymentResponse second = bookingPaymentService.verifyPayment(verifyReq);

        assertTrue(first.isVerified());
        assertTrue(second.isVerified());
        assertEquals(first.getReceiptNumber(), second.getReceiptNumber());
        assertEquals(first.getTransactionReference(), second.getTransactionReference());

        // Check payment count in DB remains 1
        List<Payment> list = paymentRepository.findByBookingReference(orderRes.getBookingReference());
        assertEquals(1, list.size());
    }

    @Test
    @DisplayName("Shared Booking Mode A: Creator pays full total for the entire squad")
    void testSquadPayment_ModeA_CreatorPaysFull() {
        SquadOrderRequest req = new SquadOrderRequest();
        req.setRoomId("room-squad-test-01");
        req.setRoomCode("ZINI-9001");
        req.setEventId("evt-hyd-01"); // 1499
        req.setTicketTierId("tier-early-ga");
        req.setPaymentMode("pay_for_everyone");
        req.setPayerName("Veera Host");
        req.setPayerEmail("host@ziniworld.com");
        req.setMembers(List.of(
                Map.of("id", "usr-1", "name", "Veera", "email", "host@ziniworld.com", "isHost", true),
                Map.of("id", "usr-2", "name", "Ananya", "email", "ananya@ziniworld.com", "isHost", false),
                Map.of("id", "usr-3", "name", "Priya", "email", "priya@ziniworld.com", "isHost", false)
        ));

        CreateOrderResponse res = bookingPaymentService.createSquadOrder(req);

        assertNotNull(res);
        // 3 tickets: 1499 * 3 = 4497. Fee = 180, GST = 32. Total = 4709
        assertEquals(new BigDecimal("4709"), res.getGrandTotal());
        assertEquals(new BigDecimal("4709"), res.getAmount()); // Creator pays 100% of the total

        Payment payment = paymentRepository.findById(res.getInternalPaymentId()).orElse(null);
        assertNotNull(payment);
        assertEquals("SQUAD_CREATOR", payment.getPaymentMode());
        assertEquals("room-squad-test-01", payment.getRoomReference());
    }

    @Test
    @DisplayName("Shared Booking Mode B: Split Payment calculates exact shares with remainder rounding")
    void testSquadPayment_ModeB_SplitPaymentRounding() {
        // 3 members for event with base 1499 -> total 4709.
        // 4709 / 3 = 1569.66 per member.
        // remainder = 4709 - (1569.66 * 3) = 4709 - 4708.98 = 0.02
        // Host gets 1569.66 + 0.02 = 1569.68
        // Non-host gets 1569.66
        // 1569.68 + 1569.66 + 1569.66 = 4709.00 exactly!

        SquadOrderRequest reqCreator = new SquadOrderRequest();
        reqCreator.setRoomId("room-squad-test-02");
        reqCreator.setRoomCode("ZINI-9002");
        reqCreator.setEventId("evt-hyd-01");
        reqCreator.setTicketTierId("tier-early-ga");
        reqCreator.setPaymentMode("split_payment");
        reqCreator.setPayerName("Veera Host");
        reqCreator.setPayerEmail("host@ziniworld.com");
        reqCreator.setMembers(List.of(
                Map.of("id", "usr-1", "name", "Veera", "email", "host@ziniworld.com", "isHost", true),
                Map.of("id", "usr-2", "name", "Ananya", "email", "ananya@ziniworld.com", "isHost", false),
                Map.of("id", "usr-3", "name", "Priya", "email", "priya@ziniworld.com", "isHost", false)
        ));

        CreateOrderResponse resCreator = bookingPaymentService.createSquadOrder(reqCreator);
        assertEquals(new BigDecimal("1569.68"), resCreator.getAmount());

        SquadOrderRequest reqMember = new SquadOrderRequest();
        reqMember.setRoomId("room-squad-test-02");
        reqMember.setRoomCode("ZINI-9002");
        reqMember.setEventId("evt-hyd-01");
        reqMember.setTicketTierId("tier-early-ga");
        reqMember.setPaymentMode("split_payment");
        reqMember.setPayerName("Ananya Member");
        reqMember.setPayerEmail("ananya@ziniworld.com");
        reqMember.setMembers(reqCreator.getMembers());

        CreateOrderResponse resMember = bookingPaymentService.createSquadOrder(reqMember);
        assertEquals(new BigDecimal("1569.66"), resMember.getAmount());

        // Verify total sum
        BigDecimal sum = resCreator.getAmount().add(resMember.getAmount()).add(resMember.getAmount());
        assertEquals(new BigDecimal("4709.00"), sum);
    }
}
