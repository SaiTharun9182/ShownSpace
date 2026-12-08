package com.payment.gateway.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment.gateway.entity.InventoryHold;
import com.payment.gateway.entity.NightlifeEvent;
import com.payment.gateway.entity.NightlifeTableCategory;
import com.payment.gateway.entity.NightlifeTicketTier;
import com.payment.gateway.repository.InventoryHoldRepository;
import com.payment.gateway.repository.NightlifeEventRepository;
import com.payment.gateway.repository.NightlifeTableCategoryRepository;
import com.payment.gateway.repository.NightlifeTicketTierRepository;

/**
 * Durable, database-backed Inventory Hold Service.
 * Uses JPA pessimistic row locks and scheduled expiry cleanup so holds survive restarts
 * and prevent overselling across simultaneous users and application instances.
 */
@Service
public class TicketHoldService {

    private static final Logger logger = LoggerFactory.getLogger(TicketHoldService.class);

    @Value("${nightlife.hold.duration.seconds:600}")
    private long holdDurationSeconds = 600;

    private final EventService eventService;
    private final InventoryHoldRepository holdRepository;
    private final NightlifeEventRepository nightlifeEventRepository;
    private final NightlifeTicketTierRepository ticketTierRepository;
    private final NightlifeTableCategoryRepository tableCategoryRepository;

    public TicketHoldService(
            EventService eventService,
            InventoryHoldRepository holdRepository,
            NightlifeEventRepository nightlifeEventRepository,
            NightlifeTicketTierRepository ticketTierRepository,
            NightlifeTableCategoryRepository tableCategoryRepository) {
        this.eventService = eventService;
        this.holdRepository = holdRepository;
        this.nightlifeEventRepository = nightlifeEventRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.tableCategoryRepository = tableCategoryRepository;
    }

    @Scheduled(fixedDelay = 30000)
    @Transactional(transactionManager = "eventsTransactionManager")
    public void cleanupExpiredHolds() {
        LocalDateTime now = LocalDateTime.now();
        List<InventoryHold> expired = holdRepository.findByStatusAndExpiresAtBefore("ACTIVE", now);
        for (InventoryHold hold : expired) {
            releaseHoldEntities(hold, "EXPIRED");
        }
        // Only expire PAYMENT_PENDING holds after a generous 15-minute grace past expiresAt
        // so delayed gateway webhooks/notifications do not prematurely release inventory.
        List<InventoryHold> stalePending = holdRepository.findByStatusAndExpiresAtBefore(
                "PAYMENT_PENDING", now.minusMinutes(15));
        for (InventoryHold hold : stalePending) {
            releaseHoldEntities(hold, "EXPIRED");
        }
    }

    private void releaseHoldEntities(InventoryHold hold, String targetStatus) {
        if ("RELEASED".equals(hold.getStatus()) || "CONSUMED".equals(hold.getStatus()) || "EXPIRED".equals(hold.getStatus())) {
            return;
        }
        if (hold.getTicketTierId() != null && !hold.getTicketTierId().isBlank() && hold.getTicketQuantity() > 0) {
            ticketTierRepository.findByIdForUpdate(hold.getTicketTierId()).ifPresent(tier -> {
                int newHeld = Math.max(0, (tier.getHeldQuantity() != null ? tier.getHeldQuantity() : 0) - hold.getTicketQuantity());
                tier.setHeldQuantity(newHeld);
                ticketTierRepository.save(tier);
            });
        }
        if (hold.getTableCategoryId() != null && !hold.getTableCategoryId().isBlank() && hold.getTableQuantity() > 0) {
            tableCategoryRepository.findByIdForUpdate(hold.getTableCategoryId()).ifPresent(tbl -> {
                int newHeld = Math.max(0, (tbl.getHeldTables() != null ? tbl.getHeldTables() : 0) - hold.getTableQuantity());
                tbl.setHeldTables(newHeld);
                tableCategoryRepository.save(tbl);
            });
        }
        hold.setStatus(targetStatus);
        holdRepository.save(hold);
        logger.info("Hold {} transitioned to {}", hold.getHoldToken(), targetStatus);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> acquireNightlifeHold(
            String eventId,
            String ticketTierId,
            int ticketQuantity,
            String tableCategoryId,
            int tableQuantity,
            String sessionId,
            String userMobile) {

        cleanupExpiredHolds();

        if ((ticketTierId == null || ticketTierId.isBlank() || ticketQuantity <= 0)
                && (tableCategoryId == null || tableCategoryId.isBlank() || tableQuantity <= 0)) {
            throw new IllegalArgumentException("Select at least one ticket pass or table category to hold.");
        }

        NightlifeEvent event = nightlifeEventRepository.findById(eventId)
                .filter(NightlifeEvent::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Nightlife event not found: " + eventId));

        if ("CANCELLED".equalsIgnoreCase(event.getStatus()) || "COMPLETED".equalsIgnoreCase(event.getStatus()) || "SOLD_OUT".equalsIgnoreCase(event.getStatus())) {
            throw new IllegalStateException("This event is not open for booking (status: " + event.getStatus() + ").");
        }
        ZoneId zone = ZoneId.of(event.getTimezone() != null ? event.getTimezone() : "Asia/Kolkata");
        LocalDateTime nowInVenueZone = LocalDateTime.now(zone);
        if (event.getBookingCutoffDateTime() != null && nowInVenueZone.isAfter(event.getBookingCutoffDateTime())) {
            throw new IllegalStateException("Booking cutoff time has passed for this event.");
        }
        if (event.getEndDateTime() != null && nowInVenueZone.isAfter(event.getEndDateTime())) {
            throw new IllegalStateException("This event has already ended.");
        }

        int remainingTierSeats = 0;
        int remainingTables = 0;

        if (ticketTierId != null && !ticketTierId.isBlank() && ticketQuantity > 0) {
            NightlifeTicketTier tier = ticketTierRepository.findByIdForUpdate(ticketTierId)
                    .filter(t -> t.isActive() && t.getEventId().equals(event.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Ticket tier not found for event: " + ticketTierId));

            if (ticketQuantity < tier.getMinQuantity() || ticketQuantity > tier.getMaxPerOrder()) {
                throw new IllegalArgumentException("Quantity for " + tier.getName()
                        + " must be between " + tier.getMinQuantity() + " and " + tier.getMaxPerOrder() + ".");
            }

            int netAvail = tier.getNetAvailable();
            if (netAvail < ticketQuantity) {
                throw new IllegalStateException("Denied: Only " + netAvail + " pass(es) available for " + tier.getName() + ".");
            }
            tier.setHeldQuantity((tier.getHeldQuantity() != null ? tier.getHeldQuantity() : 0) + ticketQuantity);
            ticketTierRepository.save(tier);
            remainingTierSeats = netAvail - ticketQuantity;
        }

        if (tableCategoryId != null && !tableCategoryId.isBlank() && tableQuantity > 0) {
            NightlifeTableCategory table = tableCategoryRepository.findByIdForUpdate(tableCategoryId)
                    .filter(t -> t.isActive() && t.getEventId().equals(event.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Table category not found for event: " + tableCategoryId));

            int netTables = table.getNetAvailableTables();
            if (netTables < tableQuantity) {
                throw new IllegalStateException("Denied: Only " + netTables + " table(s) available for " + table.getName() + ".");
            }
            table.setHeldTables((table.getHeldTables() != null ? table.getHeldTables() : 0) + tableQuantity);
            tableCategoryRepository.save(table);
            remainingTables = netTables - tableQuantity;
        }

        String effectiveSession = (sessionId == null || sessionId.isBlank()) ? UUID.randomUUID().toString() : sessionId;
        String holdToken = "NLH-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusSeconds(holdDurationSeconds);

        String resourceType = (ticketQuantity > 0 && tableQuantity > 0) ? "NIGHTLIFE_COMBO"
                : (tableQuantity > 0 ? "NIGHTLIFE_TABLE" : "NIGHTLIFE_TICKET");

        InventoryHold hold = new InventoryHold();
        hold.setHoldToken(holdToken);
        hold.setResourceType(resourceType);
        hold.setEventId(event.getId());
        hold.setTicketTierId(ticketQuantity > 0 ? ticketTierId : null);
        hold.setTicketQuantity(Math.max(0, ticketQuantity));
        hold.setTableCategoryId(tableQuantity > 0 ? tableCategoryId : null);
        hold.setTableQuantity(Math.max(0, tableQuantity));
        hold.setSessionId(effectiveSession);
        hold.setUserMobile(userMobile);
        hold.setStatus("ACTIVE");
        hold.setCreatedAt(now);
        hold.setExpiresAt(expiresAt);
        holdRepository.save(hold);

        Instant expiresInstant = expiresAt.atZone(ZoneId.systemDefault()).toInstant();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("success", true);
        resp.put("holdToken", holdToken);
        resp.put("resourceType", resourceType);
        resp.put("eventId", event.getId());
        resp.put("ticketTierId", hold.getTicketTierId());
        resp.put("ticketQuantity", hold.getTicketQuantity());
        resp.put("tableCategoryId", hold.getTableCategoryId());
        resp.put("tableQuantity", hold.getTableQuantity());
        resp.put("expiresAt", expiresInstant.toString());
        resp.put("holdDurationSeconds", holdDurationSeconds);
        resp.put("remainingSeats", remainingTierSeats);
        resp.put("remainingTables", remainingTables);
        resp.put("serverTime", Instant.now().toString());
        return resp;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public InventoryHold validateAndMarkPaymentPending(String holdToken) {
        if (holdToken == null || holdToken.isBlank()) {
            throw new IllegalArgumentException("A valid hold token is required.");
        }
        InventoryHold hold = holdRepository.findByHoldTokenForUpdate(holdToken.trim())
                .orElseThrow(() -> new IllegalStateException("Inventory hold not found or expired: " + holdToken));

        if ("CONSUMED".equals(hold.getStatus())) {
            return hold;
        }
        if ("RELEASED".equals(hold.getStatus()) || "EXPIRED".equals(hold.getStatus())) {
            throw new IllegalStateException("Your inventory hold has expired or been released. Please select slots again.");
        }
        if ("ACTIVE".equals(hold.getStatus()) && hold.isExpired()) {
            releaseHoldEntities(hold, "EXPIRED");
            throw new IllegalStateException("Your inventory hold timed out. Please re-acquire availability.");
        }
        hold.setStatus("PAYMENT_PENDING");
        if (hold.getExpiresAt().isBefore(LocalDateTime.now().plusMinutes(5))) {
            hold.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        }
        return holdRepository.save(hold);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void consumeNightlifeHold(String holdToken) {
        if (holdToken == null || holdToken.isBlank()) return;
        holdRepository.findByHoldTokenForUpdate(holdToken.trim()).ifPresent(hold -> {
            if ("CONSUMED".equals(hold.getStatus())) {
                return;
            }
            if ("RELEASED".equals(hold.getStatus()) || "EXPIRED".equals(hold.getStatus())) {
                throw new IllegalStateException("Cannot confirm booking: hold " + holdToken + " is no longer valid (" + hold.getStatus() + ").");
            }
            if (hold.getTicketTierId() != null && hold.getTicketQuantity() > 0) {
                NightlifeTicketTier tier = ticketTierRepository.findByIdForUpdate(hold.getTicketTierId())
                        .orElseThrow(() -> new IllegalStateException("Ticket tier missing during confirmation"));
                if (tier.getAvailableQuantity() < hold.getTicketQuantity()) {
                    throw new IllegalStateException("Insufficient ticket inventory during confirmation");
                }
                tier.setAvailableQuantity(tier.getAvailableQuantity() - hold.getTicketQuantity());
                tier.setHeldQuantity(Math.max(0, tier.getHeldQuantity() - hold.getTicketQuantity()));
                ticketTierRepository.save(tier);
            }
            if (hold.getTableCategoryId() != null && hold.getTableQuantity() > 0) {
                NightlifeTableCategory tbl = tableCategoryRepository.findByIdForUpdate(hold.getTableCategoryId())
                        .orElseThrow(() -> new IllegalStateException("Table category missing during confirmation"));
                if (tbl.getAvailableTables() < hold.getTableQuantity()) {
                    throw new IllegalStateException("Insufficient table inventory during confirmation");
                }
                tbl.setAvailableTables(tbl.getAvailableTables() - hold.getTableQuantity());
                tbl.setHeldTables(Math.max(0, tbl.getHeldTables() - hold.getTableQuantity()));
                tableCategoryRepository.save(tbl);
            }
            hold.setStatus("CONSUMED");
            holdRepository.save(hold);
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> acquireHold(String eventId, String tierId, String seatNumber, int quantity, String sessionId) {
        cleanupExpiredHolds();

        if (quantity <= 0) {
            throw new IllegalArgumentException("Hold quantity must be at least 1");
        }
        String effectiveSession = (sessionId == null || sessionId.isBlank()) ? UUID.randomUUID().toString() : sessionId;

        List<InventoryHold> activeEventHolds = holdRepository.findByEventIdAndStatusIn(
                eventId, List.of("ACTIVE", "PAYMENT_PENDING"));

        if (seatNumber != null && !seatNumber.isBlank()) {
            for (InventoryHold h : activeEventHolds) {
                if (seatNumber.equalsIgnoreCase(h.getSeatNumber())
                        && !h.getSessionId().equals(effectiveSession)
                        && !h.isExpired()) {
                    throw new IllegalStateException("Denied: Seat " + seatNumber + " is currently locked by another customer. Multi-access denied.");
                }
            }
        }

        int availableInDb = eventService.getTierAvailableSeats(eventId, tierId);
        int heldByOthers = 0;
        for (InventoryHold h : activeEventHolds) {
            if (h.getTicketTierId() != null && h.getTicketTierId().equalsIgnoreCase(tierId)
                    && !h.getSessionId().equals(effectiveSession)
                    && !h.isExpired()) {
                heldByOthers += h.getTicketQuantity();
            }
        }

        int netAvailable = availableInDb - heldByOthers;
        if (netAvailable < quantity) {
            throw new IllegalStateException("Denied: Insufficient tickets available. Only " + Math.max(0, netAvailable)
                    + " pass(es) available. " + (heldByOthers > 0 ? "Some tickets are currently held by another attendee." : "Sold Out."));
        }

        String holdToken = "HOLD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusSeconds(holdDurationSeconds);

        InventoryHold hold = new InventoryHold();
        hold.setHoldToken(holdToken);
        hold.setResourceType("EVENT_TICKET");
        hold.setEventId(eventId);
        hold.setTicketTierId(tierId);
        hold.setTicketQuantity(quantity);
        hold.setSeatNumber(seatNumber);
        hold.setSessionId(effectiveSession);
        hold.setStatus("ACTIVE");
        hold.setCreatedAt(now);
        hold.setExpiresAt(expiresAt);
        holdRepository.save(hold);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("success", true);
        resp.put("holdToken", holdToken);
        resp.put("eventId", eventId);
        resp.put("tierId", tierId);
        resp.put("quantity", quantity);
        resp.put("sessionId", effectiveSession);
        resp.put("expiresAt", expiresAt.atZone(ZoneId.systemDefault()).toInstant().toString());
        resp.put("holdDurationSeconds", holdDurationSeconds);
        resp.put("remainingSeats", netAvailable - quantity);
        resp.put("message", "Ticket(s) successfully held for 10 minutes. Exclusive access guaranteed.");
        return resp;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void releaseHold(String holdToken) {
        if (holdToken == null || holdToken.isBlank()) return;
        holdRepository.findByHoldTokenForUpdate(holdToken.trim()).ifPresent(hold -> {
            if ("ACTIVE".equals(hold.getStatus()) || "PAYMENT_PENDING".equals(hold.getStatus())) {
                releaseHoldEntities(hold, "RELEASED");
            }
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void consumeHold(String holdToken) {
        if (holdToken == null || holdToken.isBlank()) return;
        holdRepository.findByHoldTokenForUpdate(holdToken.trim()).ifPresent(hold -> {
            if ("EVENT_TICKET".equals(hold.getResourceType())) {
                hold.setStatus("CONSUMED");
                holdRepository.save(hold);
            } else {
                consumeNightlifeHold(holdToken);
            }
        });
    }

    public int getEffectiveAvailableSeats(String eventId, String tierId) {
        cleanupExpiredHolds();
        int inDb = eventService.getTierAvailableSeats(eventId, tierId);
        List<InventoryHold> activeEventHolds = holdRepository.findByEventIdAndStatusIn(
                eventId, List.of("ACTIVE", "PAYMENT_PENDING"));
        int held = 0;
        for (InventoryHold h : activeEventHolds) {
            if (h.getTicketTierId() != null && h.getTicketTierId().equalsIgnoreCase(tierId) && !h.isExpired()) {
                held += h.getTicketQuantity();
            }
        }
        return Math.max(0, inDb - held);
    }
}
