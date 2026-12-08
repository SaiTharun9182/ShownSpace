package com.payment.gateway.controller;

import java.time.LocalDate;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.security.JwtTokenValidator;
import com.payment.gateway.security.JwtTokenValidator.AuthPrincipal;
import com.payment.gateway.service.EventOrganiserService;

@RestController
@RequestMapping("/events-api/api/event-organiser")
public class EventOrganiserController {
    private final EventOrganiserService service;
    private final JwtTokenValidator jwt;
    public EventOrganiserController(EventOrganiserService service, JwtTokenValidator jwt) { this.service = service; this.jwt = jwt; }
    private AuthPrincipal principal(String header) { return jwt.parseAndValidate(header); }
    private ResponseEntity<?> error(RuntimeException ex) {
        HttpStatus status = ex instanceof SecurityException ? HttpStatus.FORBIDDEN :
            ex instanceof IllegalStateException ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(Map.of("message", ex.getMessage() == null ? "Request failed." : ex.getMessage()));
    }
    private ResponseEntity<?> require(AuthPrincipal p, String... roles) {
        if (p == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Please sign in to continue."));
        if (roles.length > 0 && !p.hasRole(roles)) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "You do not have permission for this action."));
        return null;
    }

    @GetMapping("/categories") public ResponseEntity<?> categories() { return ResponseEntity.ok(service.categories()); }
    @GetMapping("/venues") public ResponseEntity<?> venues(@RequestParam Map<String,String> params) {
        try { return ResponseEntity.ok(service.venues(params)); } catch (RuntimeException ex) { return error(ex); }
    }
    @GetMapping("/venues/{slugOrId}") public ResponseEntity<?> venue(@PathVariable String slugOrId) {
        try { return ResponseEntity.ok(service.venue(slugOrId)); } catch (RuntimeException ex) { return error(ex); }
    }
    @GetMapping("/venues/{venueId}/availability") public ResponseEntity<?> availability(
            @PathVariable String venueId, @RequestParam String from, @RequestParam String to,
            @RequestParam(required = false) String timeSlot) {
        try { return ResponseEntity.ok(service.availability(venueId, LocalDate.parse(from), LocalDate.parse(to), timeSlot)); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/quotes") public ResponseEntity<?> quote(@RequestBody Map<String,Object> request) {
        try { return ResponseEntity.ok(service.quote(request)); } catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/enquiries") public ResponseEntity<?> createEnquiry(@RequestBody Map<String,Object> request) {
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createEnquiry(request)); } catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/bookings") public ResponseEntity<?> createBooking(@RequestBody Map<String,Object> request,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createBooking(request, p.getMobileNumber(), p.getFullName(), p.getEmail())); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @GetMapping("/bookings/mine") public ResponseEntity<?> myBookings(@RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        return ResponseEntity.ok(service.myBookings(p.getMobileNumber()));
    }
    @GetMapping("/bookings/{id}") public ResponseEntity<?> booking(@PathVariable String id, @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.bookingForCustomer(id, p.getMobileNumber(), p.hasRole("ADMIN"))); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PatchMapping("/bookings/{id}/cancel") public ResponseEntity<?> cancel(@PathVariable String id, @RequestBody(required=false) Map<String,Object> body,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { String reason = body == null ? "Cancelled by customer" : String.valueOf(body.getOrDefault("reason", "Cancelled by customer"));
            return ResponseEntity.ok(service.cancelBooking(id, p.getMobileNumber(), p.hasRole("ADMIN"), reason)); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/bookings/{id}/reschedule") public ResponseEntity<?> reschedule(@PathVariable String id, @RequestBody Map<String,Object> body,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.rescheduleBooking(id, p.getMobileNumber(), LocalDate.parse(String.valueOf(body.get("eventDate"))), String.valueOf(body.get("timeSlot")))); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/bookings/{id}/payment-order") public ResponseEntity<?> paymentOrder(@PathVariable String id,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createPaymentOrder(id, p.getMobileNumber())); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/bookings/{id}/sandbox-authorize") public ResponseEntity<?> sandboxAuthorize(@PathVariable String id,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.authorizeSandbox(id, p.getMobileNumber())); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/payments/verify") public ResponseEntity<?> verifyPayment(@RequestBody Map<String,Object> request,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.verifyPayment(request, p.getMobileNumber())); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/payments/webhook") public ResponseEntity<?> webhook(@RequestBody String payload,
            @RequestHeader(value="X-Razorpay-Signature", required=false) String signature) {
        if (service.handlePaymentWebhook(payload, signature)) return ResponseEntity.ok(Map.of("status", "ok"));
        return ResponseEntity.badRequest().body(Map.of("message", "Webhook signature verification failed."));
    }

    @GetMapping("/admin/bookings") public ResponseEntity<?> managementBookings(@RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        return ResponseEntity.ok(service.managementBookings(p.getMobileNumber(), p.hasRole("ADMIN")));
    }
    @GetMapping("/admin/enquiries") public ResponseEntity<?> managementEnquiries(@RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        return ResponseEntity.ok(service.managementEnquiries(p.getMobileNumber(), p.hasRole("ADMIN")));
    }
    @PatchMapping("/organizer/bookings/{id}") public ResponseEntity<?> updateBooking(@PathVariable String id, @RequestBody Map<String,Object> changes,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.updateBooking(id, changes, p.getMobileNumber(), p.hasRole("ADMIN"))); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PatchMapping("/admin/enquiries/{id}") public ResponseEntity<?> updateEnquiry(@PathVariable String id, @RequestBody Map<String,Object> changes,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.updateEnquiry(id, changes, p.getMobileNumber(), p.hasRole("ADMIN"))); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/admin/bookings/{id}/refund-confirmed") public ResponseEntity<?> confirmRefund(@PathVariable String id,
            @RequestBody(required=false) Map<String,Object> body,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ADMIN"); if (denied != null) return denied;
        try { String note = body == null ? "" : String.valueOf(body.getOrDefault("note", ""));
            return ResponseEntity.ok(service.confirmRefund(id, note)); }
        catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/admin/categories") public ResponseEntity<?> createCategory(@RequestBody Map<String,Object> request,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createCategory(request)); } catch (RuntimeException ex) { return error(ex); }
    }
    @PatchMapping("/admin/categories/{id}") public ResponseEntity<?> updateCategory(@PathVariable String id, @RequestBody Map<String,Object> changes,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.updateCategory(id, changes)); } catch (RuntimeException ex) { return error(ex); }
    }
    @DeleteMapping("/admin/categories/{id}") public ResponseEntity<?> deleteCategory(@PathVariable String id,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ADMIN"); if (denied != null) return denied;
        try { service.deleteCategory(id); return ResponseEntity.noContent().build(); } catch (RuntimeException ex) { return error(ex); }
    }
    @PostMapping("/organizer/venues") public ResponseEntity<?> createVenue(@RequestBody Map<String,Object> request,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createVenue(request, p.getMobileNumber())); } catch (RuntimeException ex) { return error(ex); }
    }
    @PatchMapping("/organizer/venues/{id}") public ResponseEntity<?> updateVenue(@PathVariable String id, @RequestBody Map<String,Object> changes,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ORGANIZER", "ADMIN"); if (denied != null) return denied;
        try { return ResponseEntity.ok(service.updateVenue(id, changes, p.getMobileNumber(), p.hasRole("ADMIN"))); } catch (RuntimeException ex) { return error(ex); }
    }
    @DeleteMapping("/admin/venues/{id}") public ResponseEntity<?> deleteVenue(@PathVariable String id,
            @RequestHeader(value="Authorization", required=false) String auth) {
        AuthPrincipal p = principal(auth); ResponseEntity<?> denied = require(p, "ADMIN"); if (denied != null) return denied;
        try { service.deleteVenue(id); return ResponseEntity.noContent().build(); } catch (RuntimeException ex) { return error(ex); }
    }
}
