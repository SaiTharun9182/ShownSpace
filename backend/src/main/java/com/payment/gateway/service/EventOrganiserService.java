package com.payment.gateway.service;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.payment.gateway.entity.EventOrganiserBooking;
import com.payment.gateway.entity.EventOrganiserCategory;
import com.payment.gateway.entity.EventOrganiserEnquiry;
import com.payment.gateway.entity.EventOrganiserVenue;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.repository.EventOrganiserBookingRepository;
import com.payment.gateway.repository.EventOrganiserCategoryRepository;
import com.payment.gateway.repository.EventOrganiserEnquiryRepository;
import com.payment.gateway.repository.EventOrganiserVenueRepository;
import com.payment.gateway.repository.PaymentRepository;

@Service
public class EventOrganiserService {
    private static final List<String> BLOCKING_STATUSES = List.of("Pending", "Approved", "Confirmed");
    private final EventOrganiserCategoryRepository categoryRepo;
    private final EventOrganiserVenueRepository venueRepo;
    private final EventOrganiserBookingRepository bookingRepo;
    private final EventOrganiserEnquiryRepository enquiryRepo;
    private final PaymentRepository paymentRepo;
    private final ObjectMapper mapper;
    private final RazorpayService razorpay;
    @Value("${event-organiser.service-fee-rate:0.05}") private BigDecimal serviceFeeRate;
    @Value("${payment.demo.enabled:true}") private boolean demoPaymentEnabled;
    @Value("${payment.mode:SANDBOX}") private String paymentMode;

    public EventOrganiserService(EventOrganiserCategoryRepository categoryRepo, EventOrganiserVenueRepository venueRepo,
            EventOrganiserBookingRepository bookingRepo, EventOrganiserEnquiryRepository enquiryRepo,
            PaymentRepository paymentRepo, ObjectMapper mapper, RazorpayService razorpay) {
        this.categoryRepo = categoryRepo; this.venueRepo = venueRepo; this.bookingRepo = bookingRepo;
        this.enquiryRepo = enquiryRepo; this.paymentRepo = paymentRepo; this.mapper = mapper; this.razorpay = razorpay;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void seedIfEmpty() {
        if (categoryRepo.count() > 0 || venueRepo.count() > 0) return;
        try (InputStream input = new ClassPathResource("event-organiser-seed.json").getInputStream()) {
            JsonNode seed = mapper.readTree(input);
            for (JsonNode node : seed.path("categories")) {
                EventOrganiserCategory category = new EventOrganiserCategory();
                category.setId(text(node, "id", UUID.randomUUID().toString()));
                category.setSlug(text(node, "slug", category.getId()));
                category.setName(text(node, "name", "Event category"));
                category.setPayloadJson(node.toString());
                categoryRepo.save(category);
            }
            for (JsonNode node : seed.path("venues")) venueRepo.save(venueFromNode(node));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to initialize Event Organiser seed catalog", ex);
        }
    }

    public List<Map<String,Object>> categories() { return categoryRepo.findByActiveTrueOrderByNameAsc().stream().map(c -> parseMap(c.getPayloadJson())).toList(); }
    public List<Map<String,Object>> venues(Map<String,String> filters) {
        List<Map<String,Object>> rows = venueRepo.findByActiveTrueOrderByNameAsc().stream().map(v -> venueMap(v)).filter(v -> matches(v, filters)).collect(Collectors.toCollection(ArrayList::new));
        String sort = filters.getOrDefault("sort", "popular");
        Comparator<Map<String,Object>> comparator = switch (sort) {
            case "price-low" -> Comparator.comparing(v -> decimal(v.get("startingPrice")));
            case "price-high" -> Comparator.comparing((Map<String,Object> v) -> decimal(v.get("startingPrice"))).reversed();
            case "rating" -> Comparator.comparing((Map<String,Object> v) -> decimal(v.get("rating"))).reversed();
            default -> Comparator.comparing((Map<String,Object> v) -> decimal(v.get("popularity"))).reversed();
        };
        rows.sort(comparator);
        int page = Math.max(0, integer(filters.get("page"), 0));
        int size = Math.min(100, Math.max(1, integer(filters.get("size"), 100)));
        int from = Math.min(rows.size(), page * size), to = Math.min(rows.size(), from + size);
        return rows.subList(from, to);
    }
    public Map<String,Object> venue(String idOrSlug) { return venueMap(findVenue(idOrSlug)); }

    public Map<String,Object> availability(String idOrSlug, LocalDate from, LocalDate to, String timeSlot) {
        EventOrganiserVenue venue = findVenue(idOrSlug);
        if (from == null || to == null || to.isBefore(from) || to.isAfter(from.plusMonths(12))) throw new IllegalArgumentException("Availability range must be within 12 months.");
        List<EventOrganiserBooking> bookings = bookingRepo.findByVenueIdAndEventDateBetweenAndStatusIn(venue.getId(), from, to, BLOCKING_STATUSES);
        Set<LocalDate> blocked = bookings.stream().filter(b -> timeSlot == null || timeSlot.isBlank() || timeSlot.equals(b.getTimeSlot())).map(EventOrganiserBooking::getEventDate).collect(Collectors.toSet());
        List<String> dates = blocked.stream().sorted().map(LocalDate::toString).toList();
        return Map.of("venueId", venue.getId(), "from", from.toString(), "to", to.toString(), "timeSlot", timeSlot == null ? "" : timeSlot,
                "unavailableDates", dates, "available", from.equals(to) && !blocked.contains(from));
    }

    public Map<String,Object> quote(Map<String,Object> request) {
        EventOrganiserVenue venue = findVenue(required(request, "venueId"));
        int guests = integer(request.get("guestCount"), 0);
        if (guests < 1 || guests > venue.getCapacity()) throw new IllegalArgumentException("Guest count must be between 1 and venue capacity.");
        JsonNode payload = parseJson(venue.getPayloadJson());
        String packageName = optionalString(request.get("packageName"), "Venue only");
        JsonNode packages = payload.path("packages");
        BigDecimal base = null;
        for (JsonNode item : packages) if (packageName.equals(text(item, "name", ""))) { base = decimal(item.path("price").asText("0")); break; }
        if (base == null) throw new IllegalArgumentException("Select a valid package for this venue.");
        JsonNode seed = readSeed();
        Map<String,JsonNode> addOnById = new HashMap<>();
        for (JsonNode item : seed.path("addOns")) addOnById.put(text(item, "id", ""), item);
        List<Map<String,Object>> selected = new ArrayList<>();
        BigDecimal extras = BigDecimal.ZERO;
        for (Object raw : asList(request.get("addOnIds"))) {
            String id = String.valueOf(raw);
            JsonNode item = addOnById.get(id);
            if (item == null) throw new IllegalArgumentException("One of the selected add-ons is not available.");
            BigDecimal price = decimal(item.path("price").asText("0")); extras = extras.add(price);
            selected.add(Map.of("id", id, "name", text(item, "name", id), "price", price));
        }
        BigDecimal subtotal = base.add(extras);
        BigDecimal fee = subtotal.multiply(serviceFeeRate).setScale(0, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(fee);
        return Map.of("venuePrice", base, "extrasPrice", extras, "serviceFee", fee, "total", total,
                "guestCount", guests, "packageName", packageName, "addOns", selected, "currency", "INR");
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> createBooking(Map<String,Object> request, String customerMobile, String customerName, String customerEmail) {
        EventOrganiserVenue venue = venueRepo.findLockedActiveById(required(request, "venueId")).orElseGet(() -> findVenue(required(request, "venueId")));
        LocalDate date = parseDate(required(request, "eventDate"));
        if (date.isBefore(LocalDate.now())) throw new IllegalArgumentException("Event date must be today or later.");
        String timeSlot = required(request, "timeSlot");
        int guests = integer(request.get("guestCount"), 0);
        if (guests < 1 || guests > venue.getCapacity()) throw new IllegalArgumentException("Guest count must be between 1 and venue capacity.");
        if (!validTimeSlot(timeSlot)) throw new IllegalArgumentException("Choose a valid event time slot.");
        if (!bookingRepo.findByVenueIdAndEventDateAndTimeSlotAndStatusIn(venue.getId(), date, timeSlot, BLOCKING_STATUSES).isEmpty())
            throw new IllegalStateException("This venue and time slot are already requested or booked.");
        Map<String,Object> quote = quote(request);
        Map<String,Object> customer = request.get("customer") instanceof Map<?,?> m ? castMap(m) : Map.of();
        String name = optionalString(customer.get("name"), customerName);
        String email = optionalString(customer.get("email"), customerEmail);
        String phone = optionalString(customer.get("phone"), customerMobile);
        if (name.isBlank() || email.isBlank() || phone.isBlank()) throw new IllegalArgumentException("Customer name, email, and phone are required.");
        EventOrganiserBooking booking = new EventOrganiserBooking();
        booking.setId("EO-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        booking.setVenueId(venue.getId()); booking.setVenueName(venue.getName()); booking.setVenueSlug(venue.getSlug());
        booking.setCity(venue.getCity()); booking.setArea(venue.getArea());
        booking.setCategorySlug(optionalString(request.get("categorySlug"), ""));
        booking.setCategoryName(categoryName(booking.getCategorySlug()));
        booking.setSubType(optionalString(request.get("subType"), ""));
        booking.setEventDate(date); booking.setTimeSlot(timeSlot); booking.setGuestCount(guests);
        booking.setCustomerName(name); booking.setCustomerEmail(email); booking.setCustomerPhone(phone); booking.setCustomerMobile(customerMobile);
        booking.setOwnerMobile(venue.getOwnerMobile()); booking.setSpecialRequests(optionalString(customer.get("specialRequests"), ""));
        booking.setPackageName(String.valueOf(quote.get("packageName")));
        booking.setAddOnsJson(writeJson(quote.get("addOns"))); booking.setPriceJson(writeJson(quote));
        booking.setTotalAmount(decimal(quote.get("total"))); booking.setStatus("Pending"); booking.setPaymentStatus("UNPAID");
        return bookingMap(bookingRepo.save(booking));
    }

    public List<Map<String,Object>> myBookings(String mobile) {
        return bookingRepo.findByCustomerMobileOrderByCreatedAtDesc(mobile).stream().map(this::bookingMap).toList();
    }
    public List<Map<String,Object>> managementBookings(String mobile, boolean admin) {
        List<EventOrganiserBooking> rows = admin ? bookingRepo.findAllByOrderByCreatedAtDesc() : bookingRepo.findByOwnerMobileOrderByCreatedAtDesc(mobile);
        return rows.stream().map(this::bookingMap).toList();
    }
    public List<Map<String,Object>> managementEnquiries(String mobile, boolean admin) {
        List<EventOrganiserEnquiry> rows = admin ? enquiryRepo.findAllByOrderByCreatedAtDesc() : enquiryRepo.findByOwnerMobileOrderByCreatedAtDesc(mobile);
        return rows.stream().map(this::enquiryMap).toList();
    }
    public Map<String,Object> bookingForCustomer(String id, String mobile, boolean admin) {
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, admin); return bookingMap(b);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> cancelBooking(String id, String mobile, boolean admin, String reason) {
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, admin);
        if (List.of("Cancelled", "Rejected", "Completed").contains(b.getStatus())) throw new IllegalStateException("This booking can no longer be cancelled.");
        b.setStatus("Cancelled"); if ("PAID".equals(b.getPaymentStatus())) b.setRefundStatus("REFUND_PENDING");
        return bookingMap(bookingRepo.save(b));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> rescheduleBooking(String id, String mobile, LocalDate date, String timeSlot) {
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, false);
        if (!"Pending".equals(b.getStatus()) || !"UNPAID".equals(b.getPaymentStatus())) throw new IllegalStateException("Only unpaid pending requests can be rescheduled.");
        if (date.isBefore(LocalDate.now()) || !validTimeSlot(timeSlot)) throw new IllegalArgumentException("Choose a valid future date and time slot.");
        venueRepo.findLockedActiveById(b.getVenueId()).orElseThrow(() -> new IllegalArgumentException("Venue is unavailable."));
        if (!bookingRepo.findByVenueIdAndEventDateAndTimeSlotAndStatusIn(b.getVenueId(), date, timeSlot, BLOCKING_STATUSES).stream().filter(other -> !other.getId().equals(id)).toList().isEmpty())
            throw new IllegalStateException("That date and time slot is already requested or booked.");
        b.setEventDate(date); b.setTimeSlot(timeSlot);
        return bookingMap(bookingRepo.save(b));
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> updateBooking(String id, Map<String,Object> changes, String mobile, boolean admin) {
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, admin);
        String status = optionalString(changes.get("status"), "");
        if (status.isBlank()) throw new IllegalArgumentException("Booking status is required.");
        if (!List.of("Approved", "Rejected", "Completed", "Cancelled").contains(status)) throw new IllegalArgumentException("Unsupported booking status transition.");
        if ("Pending".equals(b.getStatus()) && !List.of("Approved", "Rejected", "Cancelled").contains(status))
            throw new IllegalStateException("Pending bookings can only be approved, rejected, or cancelled.");
        if ("Approved".equals(b.getStatus()) && !List.of("Completed", "Cancelled").contains(status))
            throw new IllegalStateException("Approved bookings can only be completed or cancelled.");
        if (!List.of("Pending", "Approved").contains(b.getStatus()))
            throw new IllegalStateException("This booking is already in a terminal state.");
        if ("Completed".equals(status) && !"PAID".equals(b.getPaymentStatus())) throw new IllegalStateException("Only paid bookings can be marked completed.");
        if ("Approved".equals(status) && !"Pending".equals(b.getStatus())) throw new IllegalStateException("Only pending requests can be approved.");
        if ("Rejected".equals(status) && !"Pending".equals(b.getStatus())) throw new IllegalStateException("Only pending requests can be rejected.");
        if ("Cancelled".equals(status) && "PAID".equals(b.getPaymentStatus())) b.setRefundStatus("REFUND_PENDING");
        b.setStatus(status); return bookingMap(bookingRepo.save(b));
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> createEnquiry(Map<String,Object> request) {
        EventOrganiserVenue venue = findVenue(required(request, "venueId"));
        String name = required(request, "name"), email = required(request, "email"), phone = required(request, "phone");
        if (name.length() > 180 || email.length() > 200 || phone.length() > 40) throw new IllegalArgumentException("Enquiry fields exceed the allowed length.");
        EventOrganiserEnquiry e = new EventOrganiserEnquiry(); e.setId("ENQ-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        e.setVenueId(venue.getId()); e.setVenueName(venue.getName()); e.setName(name); e.setEmail(email); e.setPhone(phone);
        String date = optionalString(request.get("eventDate"), ""); if (!date.isBlank()) e.setEventDate(parseDate(date));
        e.setMessage(optionalString(request.get("message"), "")); e.setCustomerMobile(optionalString(request.get("customerMobile"), null)); e.setOwnerMobile(venue.getOwnerMobile());
        return enquiryMap(enquiryRepo.save(e));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> updateEnquiry(String id, Map<String,Object> changes, String mobile, boolean admin) {
        EventOrganiserEnquiry e = enquiryRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Enquiry not found."));
        if (!admin && !Objects.equals(e.getOwnerMobile(), mobile)) throw new SecurityException("You do not manage this enquiry.");
        String status = optionalString(changes.get("status"), "");
        if (!List.of("New", "Contacted", "Closed").contains(status)) throw new IllegalArgumentException("Unsupported enquiry status.");
        e.setStatus(status); return enquiryMap(enquiryRepo.save(e));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> confirmRefund(String id, String note) {
        EventOrganiserBooking b = findBooking(id);
        if (!"REFUND_PENDING".equals(b.getRefundStatus()) || b.getProviderOrderId() == null)
            throw new IllegalStateException("This booking has no pending refund.");
        b.setRefundStatus("REFUNDED");
        paymentRepo.findByProviderOrderId(b.getProviderOrderId()).ifPresent(payment -> {
            payment.setPaymentStatus("REFUNDED"); payment.setVerificationStatus("VERIFIED"); paymentRepo.save(payment);
        });
        Map<String,Object> result = bookingMap(bookingRepo.save(b)); result.put("refundNote", optionalString(note, "")); return result;
    }

    public List<Map<String,Object>> adminBookings() { return bookingRepo.findAllByOrderByCreatedAtDesc().stream().map(this::bookingMap).toList(); }
    public List<Map<String,Object>> adminEnquiries() { return enquiryRepo.findAllByOrderByCreatedAtDesc().stream().map(this::enquiryMap).toList(); }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> createCategory(Map<String,Object> request) {
        String name = required(request, "name"); String slug = optionalString(request.get("slug"), slugify(name));
        if (categoryRepo.findBySlugAndActiveTrue(slug).isPresent()) throw new IllegalArgumentException("A category with this slug already exists.");
        Map<String,Object> data = new LinkedHashMap<>(request); String id = optionalString(request.get("id"), slug);
        data.put("id", id); data.put("slug", slug); data.put("name", name); data.putIfAbsent("shortName", name); data.putIfAbsent("subTypes", List.of());
        EventOrganiserCategory c = new EventOrganiserCategory(); c.setId(id); c.setSlug(slug); c.setName(name); c.setPayloadJson(writeJson(data));
        return parseMap(categoryRepo.save(c).getPayloadJson());
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> updateCategory(String id, Map<String,Object> changes) {
        EventOrganiserCategory c = categoryRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Category not found."));
        Map<String,Object> data = parseMap(c.getPayloadJson()); data.putAll(changes); data.put("id", c.getId());
        String name = optionalString(data.get("name"), c.getName()); String slug = optionalString(data.get("slug"), c.getSlug());
        c.setName(name); c.setSlug(slug); data.put("name", name); data.put("slug", slug); c.setPayloadJson(writeJson(data));
        return parseMap(categoryRepo.save(c).getPayloadJson());
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public void deleteCategory(String id) {
        EventOrganiserCategory c = categoryRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Category not found."));
        if (venueRepo.findAll().stream().anyMatch(v -> v.isActive() && parseMap(v.getPayloadJson()).getOrDefault("categorySlugs", List.of()).toString().contains(c.getSlug())))
            throw new IllegalStateException("Move venues to another category before deleting this category.");
        c.setActive(false); categoryRepo.save(c);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> createVenue(Map<String,Object> request, String ownerMobile) {
        String name = required(request, "name"); String slug = optionalString(request.get("slug"), slugify(name));
        if (venueRepo.findBySlugAndActiveTrue(slug).isPresent()) throw new IllegalArgumentException("A venue with this slug already exists.");
        Map<String,Object> payload = new LinkedHashMap<>(request); String id = optionalString(request.get("id"), slug);
        payload.put("id", id); payload.put("slug", slug); payload.put("name", name); payload.putIfAbsent("city", "Hyderabad");
        payload.putIfAbsent("area", ""); payload.putIfAbsent("capacity", 1); payload.putIfAbsent("startingPrice", 0);
        payload.putIfAbsent("categorySlugs", List.of()); payload.putIfAbsent("packages", List.of(Map.of("name", "Venue only", "price", payload.get("startingPrice"), "detail", "Venue hire")));
        payload.putIfAbsent("gallery", payload.getOrDefault("image", "")); payload.putIfAbsent("image", ""); payload.putIfAbsent("amenities", List.of());
        EventOrganiserVenue venue = venueFromMap(payload); venue.setOwnerMobile(ownerMobile); venue.setActive(true);
        return venueMap(venueRepo.save(venue));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> updateVenue(String id, Map<String,Object> changes, String actorMobile, boolean admin) {
        EventOrganiserVenue venue = venueRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Venue not found."));
        assertVenueAccess(venue, actorMobile, admin);
        Map<String,Object> data = venueMap(venue); data.putAll(changes); data.put("id", venue.getId()); data.put("slug", venue.getSlug());
        EventOrganiserVenue updated = venueFromMap(data);
        venue.setName(updated.getName()); venue.setCity(updated.getCity()); venue.setArea(updated.getArea());
        venue.setCapacity(updated.getCapacity()); venue.setStartingPrice(updated.getStartingPrice());
        venue.setCategorySlugsJson(updated.getCategorySlugsJson()); venue.setPayloadJson(updated.getPayloadJson());
        return venueMap(venueRepo.save(venue));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public void deleteVenue(String id) { EventOrganiserVenue v = venueRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Venue not found.")); v.setActive(false); venueRepo.save(v); }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> createPaymentOrder(String id, String mobile) {
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, false);
        if (!"Approved".equals(b.getStatus())) throw new IllegalStateException("The venue must approve this request before payment.");
        if ("PAID".equals(b.getPaymentStatus())) throw new IllegalStateException("This booking is already paid.");
        if ("PAYMENT_PENDING".equals(b.getPaymentStatus()) && b.getProviderOrderId() != null) {
            Map<String,Object> existing = new LinkedHashMap<>(); existing.put("bookingId", b.getId());
            existing.put("razorpayOrderId", b.getProviderOrderId());
            existing.put("amount", b.getTotalAmount().multiply(new BigDecimal("100")).longValueExact());
            existing.put("currency", razorpay.getCurrency()); existing.put("keyId", razorpay.getKeyId());
            existing.put("demoModeAvailable", demoPaymentEnabled && "SANDBOX".equalsIgnoreCase(paymentMode));
            return existing;
        }
        long amountPaise = b.getTotalAmount().multiply(new BigDecimal("100")).longValueExact();
        JSONObject notes = new JSONObject(); notes.put("module", "EVENT_ORGANISER"); notes.put("bookingReference", b.getId());
        JSONObject order = razorpay.createOrder(amountPaise, razorpay.getCurrency(), b.getId(), notes);
        boolean sandbox = demoPaymentEnabled && "SANDBOX".equalsIgnoreCase(paymentMode);
        if (!sandbox && order.optBoolean("is_simulated", false))
            throw new IllegalStateException("Razorpay is not configured. Set valid gateway credentials before accepting live payments.");
        b.setProviderOrderId(order.getString("id")); b.setPaymentStatus("PAYMENT_PENDING"); bookingRepo.save(b);
        Payment payment = paymentRepo.findByProviderOrderId(b.getProviderOrderId()).orElseGet(Payment::new);
        payment.setAmount(b.getTotalAmount()); payment.setCurrency(razorpay.getCurrency()); payment.setPaymentMethod("RAZORPAY");
        payment.setPaymentStatus("PENDING"); payment.setVerificationStatus("PENDING"); payment.setBookingReference(b.getId());
        payment.setProviderOrderId(b.getProviderOrderId()); payment.setPayerName(b.getCustomerName());
        payment.setParticipantEmail(b.getCustomerEmail()); payment.setPaymentMode("EVENT_ORGANISER"); paymentRepo.save(payment);
        Map<String,Object> response = new LinkedHashMap<>(); response.put("bookingId", b.getId()); response.put("razorpayOrderId", b.getProviderOrderId());
        response.put("amount", amountPaise); response.put("currency", razorpay.getCurrency()); response.put("keyId", razorpay.getKeyId());
        response.put("demoModeAvailable", sandbox); return response;
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> authorizeSandbox(String id, String mobile) {
        if (!demoPaymentEnabled || !"SANDBOX".equalsIgnoreCase(paymentMode)) throw new SecurityException("Sandbox authorization is disabled.");
        EventOrganiserBooking b = findBooking(id); assertBookingAccess(b, mobile, false);
        if (!"Approved".equals(b.getStatus()) || b.getProviderOrderId() == null) throw new IllegalStateException("Create an approved booking payment order first.");
        String paymentId = "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String signature = razorpay.generateTestSignature(b.getProviderOrderId(), paymentId);
        if (!razorpay.verifyPaymentSignature(b.getProviderOrderId(), paymentId, signature)) throw new IllegalStateException("Sandbox payment signature could not be verified.");
        markPaid(b, paymentId, signature); return bookingMap(bookingRepo.save(b));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String,Object> verifyPayment(Map<String,Object> request, String mobile) {
        String orderId = optionalString(request.get("razorpay_order_id"), optionalString(request.get("razorpayOrderId"), ""));
        String paymentId = optionalString(request.get("razorpay_payment_id"), optionalString(request.get("razorpayPaymentId"), ""));
        String signature = optionalString(request.get("razorpay_signature"), optionalString(request.get("razorpaySignature"), ""));
        EventOrganiserBooking b = bookingRepo.findByProviderOrderId(orderId).orElseThrow(() -> new IllegalArgumentException("Payment order not found."));
        assertBookingAccess(b, mobile, false);
        if (!Objects.equals(b.getId(), optionalString(request.get("bookingId"), b.getId()))) throw new SecurityException("Payment booking reference does not match.");
        if (!razorpay.verifyPaymentSignature(orderId, paymentId, signature)) throw new IllegalArgumentException("Payment signature verification failed.");
        if (!"Approved".equals(b.getStatus())) throw new IllegalStateException("Booking is no longer approved for payment.");
        markPaid(b, paymentId, signature); return bookingMap(bookingRepo.save(b));
    }
    @Transactional(transactionManager = "eventsTransactionManager")
    public boolean handlePaymentWebhook(String rawPayload, String signature) {
        if (!razorpay.verifyWebhookSignature(rawPayload, signature)) return false;
        try {
            JsonNode root = mapper.readTree(rawPayload);
            String event = text(root, "event", "");
            if (!"payment.captured".equals(event) && !"order.paid".equals(event)) return true;
            String orderId = root.path("payload").path("payment").path("entity").path("order_id").asText("");
            if (orderId.isBlank()) orderId = root.path("payload").path("order").path("entity").path("id").asText("");
            String paymentId = root.path("payload").path("payment").path("entity").path("id").asText("");
            EventOrganiserBooking b = bookingRepo.findByProviderOrderId(orderId).orElse(null);
            if (b != null && !"PAID".equals(b.getPaymentStatus()) && "Approved".equals(b.getStatus())) { markPaid(b, paymentId, null); bookingRepo.save(b); }
            return true;
        } catch (Exception ex) { return false; }
    }

    private void markPaid(EventOrganiserBooking b, String paymentId, String signature) {
        b.setProviderPaymentId(paymentId); b.setPaymentStatus("PAID"); b.setStatus("Confirmed");
        paymentRepo.findByProviderOrderId(b.getProviderOrderId()).ifPresent(payment -> {
            payment.setProviderPaymentId(paymentId); payment.setPaymentStatus("SUCCESS");
            payment.setVerificationStatus("VERIFIED"); if (signature != null) payment.setSignature(signature);
            paymentRepo.save(payment);
        });
    }
    private void assertBookingAccess(EventOrganiserBooking b, String mobile, boolean admin) {
        if (!admin && (mobile == null || (!Objects.equals(mobile, b.getCustomerMobile()) && !Objects.equals(mobile, b.getOwnerMobile())))) throw new SecurityException("You are not authorized to access this booking.");
    }
    private void assertVenueAccess(EventOrganiserVenue v, String mobile, boolean admin) {
        if (!admin && (mobile == null || !Objects.equals(mobile, v.getOwnerMobile()))) throw new SecurityException("You do not manage this venue.");
    }
    private EventOrganiserBooking findBooking(String id) { return bookingRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Booking not found.")); }
    private EventOrganiserVenue findVenue(String idOrSlug) {
        return venueRepo.findById(idOrSlug).filter(EventOrganiserVenue::isActive).or(() -> venueRepo.findBySlugAndActiveTrue(idOrSlug)).orElseThrow(() -> new IllegalArgumentException("Venue not found."));
    }
    private EventOrganiserVenue venueFromNode(JsonNode n) {
        return venueFromMap(mapper.convertValue(n, new TypeReference<Map<String,Object>>() {}));
    }
    private EventOrganiserVenue venueFromMap(Map<String,Object> map) {
        EventOrganiserVenue v = new EventOrganiserVenue();
        v.setId(optionalString(map.get("id"), UUID.randomUUID().toString())); v.setSlug(optionalString(map.get("slug"), slugify(optionalString(map.get("name"), v.getId()))));
        v.setName(optionalString(map.get("name"), "Venue")); v.setCity(optionalString(map.get("city"), "Hyderabad")); v.setArea(optionalString(map.get("area"), ""));
        v.setCapacity(integer(map.get("capacity"), 1)); v.setStartingPrice(decimal(map.get("startingPrice")));
        v.setCategorySlugsJson(writeJson(map.getOrDefault("categorySlugs", List.of()))); v.setPayloadJson(writeJson(map)); return v;
    }
    private Map<String,Object> venueMap(EventOrganiserVenue venue) {
        Map<String,Object> m = parseMap(venue.getPayloadJson()); m.put("id", venue.getId()); m.put("slug", venue.getSlug()); m.put("name", venue.getName());
        m.put("city", venue.getCity()); m.put("area", venue.getArea()); m.put("capacity", venue.getCapacity()); m.put("startingPrice", venue.getStartingPrice());
        m.put("categorySlugs", parseList(venue.getCategorySlugsJson())); m.remove("ownerMobile"); return m;
    }
    private Map<String,Object> bookingMap(EventOrganiserBooking b) {
        Map<String,Object> m = new LinkedHashMap<>(); m.put("id", b.getId()); m.put("venueId", b.getVenueId()); m.put("venueName", b.getVenueName()); m.put("venueSlug", b.getVenueSlug());
        m.put("city", b.getCity()); m.put("area", b.getArea()); m.put("categorySlug", b.getCategorySlug()); m.put("categoryName", b.getCategoryName()); m.put("subType", b.getSubType());
        m.put("eventDate", b.getEventDate().toString()); m.put("timeSlot", b.getTimeSlot()); m.put("guestCount", b.getGuestCount());
        m.put("customer", Map.of("name", b.getCustomerName(), "email", b.getCustomerEmail(), "phone", b.getCustomerPhone(), "specialRequests", Optional.ofNullable(b.getSpecialRequests()).orElse("")));
        m.put("packageName", b.getPackageName()); m.put("addOns", parseList(b.getAddOnsJson())); m.put("price", parseMap(b.getPriceJson())); m.put("status", b.getStatus());
        m.put("paymentStatus", b.getPaymentStatus()); m.put("refundStatus", Optional.ofNullable(b.getRefundStatus()).orElse("NONE")); m.put("createdAt", b.getCreatedAt() == null ? null : b.getCreatedAt().toString());
        return m;
    }
    private Map<String,Object> enquiryMap(EventOrganiserEnquiry e) {
        Map<String,Object> m = new LinkedHashMap<>(); m.put("id", e.getId()); m.put("venueId", e.getVenueId()); m.put("venueName", e.getVenueName()); m.put("name", e.getName());
        m.put("email", e.getEmail()); m.put("phone", e.getPhone()); m.put("eventDate", e.getEventDate() == null ? "" : e.getEventDate().toString()); m.put("message", e.getMessage());
        m.put("status", e.getStatus()); m.put("createdAt", e.getCreatedAt() == null ? null : e.getCreatedAt().toString()); return m;
    }
    private boolean matches(Map<String,Object> v, Map<String,String> f) {
        String category=f.get("category"), city=f.get("city"), area=f.get("area"), type=f.get("type"), catering=f.get("catering"), search=f.get("search");
        List<?> slugs = v.get("categorySlugs") instanceof List<?> l ? l : List.of();
        if (category != null && !category.isBlank() && !slugs.contains(category)) return false;
        if (city != null && !city.isBlank() && !city.equalsIgnoreCase(String.valueOf(v.get("city")))) return false;
        if (area != null && !area.isBlank() && !String.valueOf(v.get("area")).toLowerCase(Locale.ROOT).contains(area.toLowerCase(Locale.ROOT))) return false;
        if (type != null && !type.isBlank() && !type.equalsIgnoreCase(String.valueOf(v.get("type")))) return false;
        if (catering != null && !catering.isBlank() && !catering.equalsIgnoreCase(String.valueOf(v.get("catering"))) && !"both".equalsIgnoreCase(String.valueOf(v.get("catering")))) return false;
        if (search != null && !search.isBlank() && !(String.valueOf(v.get("name"))+" "+v.get("area")+" "+v.get("city")+" "+v.get("description")).toLowerCase(Locale.ROOT).contains(search.toLowerCase(Locale.ROOT))) return false;
        int capacity=integer(v.get("capacity"),0); BigDecimal price=decimal(v.get("startingPrice"));
        if (f.containsKey("minCapacity") && capacity < integer(f.get("minCapacity"),0)) return false;
        if (f.containsKey("minBudget") && price.compareTo(decimal(f.get("minBudget"))) < 0) return false;
        if (f.containsKey("maxBudget") && price.compareTo(decimal(f.get("maxBudget"))) > 0) return false;
        if (f.containsKey("minRating") && decimal(v.get("rating")).compareTo(decimal(f.get("minRating"))) < 0) return false;
        for (String key : List.of("ac", "parking", "decoration")) if (f.containsKey(key) && !f.get(key).isBlank() && !f.get(key).equalsIgnoreCase(String.valueOf(v.get(key)))) return false;
        return true;
    }
    private String categoryName(String slug) { return categoryRepo.findBySlugAndActiveTrue(slug).map(c -> text(parseJson(c.getPayloadJson()), "name", "")).orElse(""); }
    private boolean validTimeSlot(String slot) { for (JsonNode s : readSeed().path("timeSlots")) if (slot.equals(s.asText())) return true; return false; }
    private JsonNode readSeed() { try (InputStream in = new ClassPathResource("event-organiser-seed.json").getInputStream()) { return mapper.readTree(in); } catch (Exception e) { throw new IllegalStateException("Unable to read organizer seed catalog", e); } }
    private JsonNode parseJson(String raw) { try { return mapper.readTree(raw == null ? "{}" : raw); } catch (Exception e) { return mapper.createObjectNode(); } }
    private Map<String,Object> parseMap(String raw) { return mapper.convertValue(parseJson(raw), new TypeReference<Map<String,Object>>() {}); }
    private List<Object> parseList(String raw) { return mapper.convertValue(parseJson(raw), new TypeReference<List<Object>>() {}); }
    private String writeJson(Object value) { try { return mapper.writeValueAsString(value); } catch (Exception e) { throw new IllegalArgumentException("Invalid data format.", e); } }
    private static List<?> asList(Object value) { return value instanceof List<?> l ? l : List.of(); }
    private static Map<String,Object> castMap(Map<?,?> source) { Map<String,Object> out = new HashMap<>(); source.forEach((k,v)->out.put(String.valueOf(k),v)); return out; }
    private static String required(Map<String,?> m, String key) { String v = optionalString(m.get(key), "").trim(); if (v.isBlank()) throw new IllegalArgumentException(key + " is required."); return v; }
    private static String optionalString(Object value, String fallback) { return value == null ? fallback : String.valueOf(value); }
    private static String text(JsonNode node, String key, String fallback) { JsonNode v=node.get(key); return v==null||v.isNull()?fallback:v.asText(fallback); }
    private static BigDecimal decimal(Object v) { try { return new BigDecimal(String.valueOf(v == null ? "0" : v)); } catch (Exception e) { return BigDecimal.ZERO; } }
    private static int integer(Object v, int fallback) { try { return Integer.parseInt(String.valueOf(v)); } catch (Exception e) { return fallback; } }
    private static LocalDate parseDate(String value) { try { return LocalDate.parse(value); } catch (Exception e) { throw new IllegalArgumentException("Date must use YYYY-MM-DD format."); } }
    private static String slugify(String text) { return text.toLowerCase(Locale.ROOT).trim().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", ""); }
}
