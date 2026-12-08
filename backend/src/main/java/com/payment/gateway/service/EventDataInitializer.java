package com.payment.gateway.service;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.CouponEntity;
import com.payment.gateway.entity.EventEntity;
import com.payment.gateway.entity.GiftCardEntity;
import com.payment.gateway.repository.CouponRepository;
import com.payment.gateway.repository.EventRepository;
import com.payment.gateway.repository.GiftCardRepository;

@Component
public class EventDataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(EventDataInitializer.class);

    private final EventRepository eventRepository;
    private final CouponRepository couponRepository;
    private final GiftCardRepository giftCardRepository;
    private final ObjectMapper objectMapper;

    public EventDataInitializer(EventRepository eventRepository, CouponRepository couponRepository,
                                GiftCardRepository giftCardRepository, ObjectMapper objectMapper) {
        this.eventRepository = eventRepository;
        this.couponRepository = couponRepository;
        this.giftCardRepository = giftCardRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        seedEvents();
        seedCoupons();
        seedGiftCards();
    }

    private void seedCoupons() {
        if (couponRepository.count() > 0) {
            logger.info("Coupons already initialized. Total count: {}", couponRepository.count());
            return;
        }

        List<CouponEntity> coupons = List.of(
                new CouponEntity("ZINI10", "10% Instant Discount on All Experiences", "PERCENTAGE", new BigDecimal("10"), new BigDecimal("500"), new BigDecimal("500"), "Instant 10% Off"),
                new CouponEntity("SQUAD10", "10% Squad Discount for Shared Bookings", "PERCENTAGE", new BigDecimal("10"), new BigDecimal("1000"), new BigDecimal("1000"), "Squad Special"),
                new CouponEntity("EARLYBIRD20", "20% Early Bird Pass Discount", "PERCENTAGE", new BigDecimal("20"), new BigDecimal("1000"), new BigDecimal("1500"), "Early Bird 20%"),
                new CouponEntity("FESTIVAL500", "Flat ₹500 Off on Mega Arena Festivals", "FIXED", new BigDecimal("500"), new BigDecimal("2000"), new BigDecimal("500"), "Flat ₹500 Off"),
                new CouponEntity("CINEPLUS50", "Flat ₹50 Off on Movie Passes & Screenings", "FIXED", new BigDecimal("50"), new BigDecimal("200"), new BigDecimal("50"), "Movie Offer"),
                new CouponEntity("VIPROYAL1500", "Flat ₹1500 Off on VIP & Platinum Hospitality", "FIXED", new BigDecimal("1500"), new BigDecimal("5000"), new BigDecimal("1500"), "VIP Exclusive")
        );

        couponRepository.saveAll(coupons);
        logger.info("Successfully seeded {} promotional coupons in H2 database.", coupons.size());
    }

    private void seedGiftCards() {
        long total = giftCardRepository.count();
        if (total > 0) {
            boolean needsRepair = false;
            for (GiftCardEntity card : giftCardRepository.findAll()) {
                boolean repaired = false;
                if (card.getStatus() == null || card.getStatus().isBlank()) {
                    card.setStatus("ACTIVE");
                    repaired = true;
                }
                if ("GIFT-ZINI-500".equalsIgnoreCase(card.getCode())
                        && (!"ACTIVE".equalsIgnoreCase(card.getStatus()) || card.getCurrentBalance() == null || card.getCurrentBalance().compareTo(new BigDecimal("500")) < 0)) {
                    card.setInitialBalance(new BigDecimal("500"));
                    card.setCurrentBalance(new BigDecimal("500"));
                    card.setStatus("ACTIVE");
                    repaired = true;
                }
                if (repaired) {
                    giftCardRepository.save(card);
                    needsRepair = true;
                }
            }
            if (needsRepair) {
                logger.info("Repaired persisted demo gift cards to their active baseline balances.");
            }
            logger.info("Gift cards already initialized. Total count: {}", total);
            return;
        }

        List<GiftCardEntity> cards = List.of(
                new GiftCardEntity("GIFT-ZINI-500", "1234", new BigDecimal("500"), "Veera Reddy", "veera.reddy@ziniworld.demo", "Tendy & Trendy Rewards", "Welcome to Tendy & Trendy Tickets!", "neon_vip"),
                new GiftCardEntity("GIFT-CINE-1000", "2026", new BigDecimal("1000"), "Demo User", "demo@cineplus.demo", "Tendy & Trendy VIP", "Enjoy premium movies and live events!", "cinema_deluxe"),
                new GiftCardEntity("GIFT-VIP-2500", "7777", new BigDecimal("2500"), "Festival Guest", "vip@cineplus.demo", "Arena Host", "All-access arena passes on us.", "music_fest")
        );

        giftCardRepository.saveAll(cards);
        logger.info("Successfully seeded {} digital gift cards in H2 database.", cards.size());
    }

    private void seedEvents() {
        List<EventEntity> existingEvents = eventRepository.findAll();
        if (!existingEvents.isEmpty()) {
            // Never delete/reseed existing event rows here: bookings and ticket
            // records may reference them. Repair only missing/outdated coordinates.
            boolean coordinatesUpdated = false;
            for (EventEntity existing : existingEvents) {
                boolean missingCoordinates = existing.getLatitude() == null || existing.getLongitude() == null;
                boolean outdatedCharminar = "evt-hyd-09".equals(existing.getId())
                        && existing.getLatitude() != null
                        && Math.abs(existing.getLatitude() - 17.3616) > 0.01;
                if (missingCoordinates || outdatedCharminar) {
                    resolveVenueCoordinates(existing);
                    coordinatesUpdated = true;
                }
            }
            if (coordinatesUpdated) {
                eventRepository.saveAll(existingEvents);
                logger.info("Repaired coordinates for existing events without deleting booking-linked records.");
            } else {
                logger.info("Events already initialized. Preserving {} existing records.", existingEvents.size());
            }
            return;
        }

        try (InputStream is = getClass().getResourceAsStream("/events-data.json")) {
            if (is == null) {
                logger.warn("events-data.json not found in classpath. Skipping event seeder.");
                return;
            }

            List<Map<String, Object>> rawEvents = objectMapper.readValue(
                    is,
                    new TypeReference<List<Map<String, Object>>>() {}
            );

            for (Map<String, Object> item : rawEvents) {
                EventEntity e = new EventEntity();
                e.setId((String) item.get("id"));
                e.setSlug((String) item.get("slug"));
                e.setTitle((String) item.get("title"));

                Object catObj = item.get("category");
                if (catObj instanceof Map) {
                    Map<?, ?> catMap = (Map<?, ?>) catObj;
                    e.setCategorySlug(String.valueOf(catMap.get("slug")));
                    e.setCategoryName(String.valueOf(catMap.get("name")));
                }

                e.setCity((String) item.get("city"));
                e.setNeighborhood((String) item.get("neighborhood"));
                e.setVenue((String) item.get("venue"));
                e.setAddress((String) item.get("address"));

                if (item.get("latitude") instanceof Number) {
                    e.setLatitude(((Number) item.get("latitude")).doubleValue());
                }
                if (item.get("longitude") instanceof Number) {
                    e.setLongitude(((Number) item.get("longitude")).doubleValue());
                }
                if (e.getLatitude() == null || e.getLongitude() == null) {
                    resolveVenueCoordinates(e);
                }

                e.setDateTime((String) item.get("dateTime"));
                e.setIsoDate((String) item.get("isoDate"));
                e.setRunningToday(Boolean.TRUE.equals(item.get("isRunningToday")));
                e.setDuration((String) item.get("duration"));
                e.setAgeRestriction((String) item.get("ageRestriction"));
                e.setLanguage((String) item.get("language"));

                if (item.get("startingPrice") instanceof Number) {
                    e.setStartingPrice(BigDecimal.valueOf(((Number) item.get("startingPrice")).doubleValue()));
                } else {
                    e.setStartingPrice(BigDecimal.ZERO);
                }

                e.setFree(Boolean.TRUE.equals(item.get("isFree")));
                e.setSquadBookingEnabled(Boolean.TRUE.equals(item.get("squadBookingEnabled")));
                e.setBookingStatus(item.get("bookingStatus") != null ? (String) item.get("bookingStatus") : "available");
                e.setFeatured(Boolean.TRUE.equals(item.get("featured")));
                e.setPromoted(Boolean.TRUE.equals(item.get("promoted")));
                e.setSampleAvailability((String) item.get("sampleAvailability"));

                if (item.get("interestedCount") instanceof Number) {
                    e.setInterestedCount(((Number) item.get("interestedCount")).intValue());
                }

                e.setPosterUrl((String) item.get("posterUrl"));
                e.setBannerUrl((String) item.get("bannerUrl"));
                e.setDescription((String) item.get("description"));

                if (item.get("tags") != null) {
                    e.setTagsJson(objectMapper.writeValueAsString(item.get("tags")));
                }
                if (item.get("gallery") != null) {
                    e.setGalleryJson(objectMapper.writeValueAsString(item.get("gallery")));
                }
                if (item.get("highlights") != null) {
                    e.setHighlightsJson(objectMapper.writeValueAsString(item.get("highlights")));
                }
                if (item.get("performers") != null) {
                    e.setPerformersJson(objectMapper.writeValueAsString(item.get("performers")));
                }
                Object tickets = item.get("ticketTypes") != null ? item.get("ticketTypes") : item.get("ticketTiers");
                if (tickets != null) {
                    e.setTicketTiersJson(objectMapper.writeValueAsString(tickets));
                }
                if (item.get("schedule") != null) {
                    e.setScheduleJson(objectMapper.writeValueAsString(item.get("schedule")));
                }
                Object venueFac = item.get("venueFacilities") != null ? item.get("venueFacilities") : item.get("venueDetails");
                if (venueFac != null) {
                    e.setVenueDetailsJson(objectMapper.writeValueAsString(venueFac));
                }
                if (item.get("faqs") != null) {
                    e.setFaqsJson(objectMapper.writeValueAsString(item.get("faqs")));
                }
                if (item.get("faqs") != null) {
                    e.setFaqsJson(objectMapper.writeValueAsString(item.get("faqs")));
                }

                e.setTotalCapacity(5000);
                e.setAvailableCapacity(5000);
                e.setActive(true);

                eventRepository.save(e);
            }

            logger.info("Successfully seeded {} curated events into H2 database.", rawEvents.size());

        } catch (Exception ex) {
            logger.error("Failed to seed events into database: {}", ex.getMessage(), ex);
        }
    }

    private void resolveVenueCoordinates(EventEntity e) {
        String venue = e.getVenue() != null ? e.getVenue().toLowerCase() : "";
        String city = e.getCity() != null ? e.getCity().toLowerCase() : "";
        String address = e.getAddress() != null ? e.getAddress().toLowerCase() : "";

        if (venue.contains("balayogi") || venue.contains("gachibowli athletic")) {
            e.setLatitude(17.4475);
            e.setLongitude(78.3496);
        } else if (venue.contains("hitex")) {
            e.setLatitude(17.4716);
            e.setLongitude(78.3739);
        } else if (venue.contains("shilpakala")) {
            e.setLatitude(17.4498);
            e.setLongitude(78.3792);
        } else if (venue.contains("indoor stadium")) {
            e.setLatitude(17.4443);
            e.setLongitude(78.3488);
        } else if (venue.contains("boulder hills")) {
            e.setLatitude(17.4326);
            e.setLongitude(78.3582);
        } else if (venue.contains("prasad")) {
            e.setLatitude(17.4125);
            e.setLongitude(78.4682);
        } else if (venue.contains("inorbit")) {
            e.setLatitude(17.4354);
            e.setLongitude(78.3872);
        } else if (venue.contains("charminar") || address.contains("charminar")) {
            e.setLatitude(17.3616);
            e.setLongitude(78.4747);
        } else if (venue.contains("culinary") || venue.contains("bakehouse")) {
            e.setLatitude(17.4325);
            e.setLongitude(78.4071);
        } else if (venue.contains("lamakaan")) {
            e.setLatitude(17.4244);
            e.setLongitude(78.4485);
        } else if (venue.contains("onegolf") || venue.contains("financial district")) {
            e.setLatitude(17.4143);
            e.setLongitude(78.3431);
        } else if (venue.contains("ananthagiri") || address.contains("vikarabad")) {
            e.setLatitude(17.3117);
            e.setLongitude(77.9625);
        } else if (venue.contains("osho") || city.contains("pune")) {
            e.setLatitude(18.5362);
            e.setLongitude(73.8941);
        } else if (venue.contains("mandapam") || venue.contains("pragati maidan") || city.contains("delhi")) {
            e.setLatitude(28.6186);
            e.setLongitude(77.2415);
        } else if (venue.contains("bal gandharva") || city.contains("mumbai")) {
            e.setLatitude(19.0657);
            e.setLongitude(72.8335);
        } else if (venue.contains("amb cinemas")) {
            e.setLatitude(17.4582);
            e.setLongitude(78.3621);
        } else if (venue.contains("jubilee hills")) {
            e.setLatitude(17.4312);
            e.setLongitude(78.4075);
        } else if (venue.contains("hicc") || venue.contains("convention centre")) {
            e.setLatitude(17.4721);
            e.setLongitude(78.3745);
        } else if (venue.contains("heart cup")) {
            e.setLatitude(17.4418);
            e.setLongitude(78.3615);
        } else if (venue.contains("t-hub")) {
            e.setLatitude(17.4402);
            e.setLongitude(78.3601);
        } else if (venue.contains("manpho") || city.contains("bengaluru") || city.contains("bangalore")) {
            e.setLatitude(13.0416);
            e.setLongitude(77.6189);
        } else if (venue.contains("jio world")) {
            e.setLatitude(19.0657);
            e.setLongitude(72.8687);
        } else if (venue.contains("nehru")) {
            e.setLatitude(28.5828);
            e.setLongitude(77.2344);
        } else if (venue.contains("vagator") || city.contains("goa")) {
            e.setLatitude(15.6030);
            e.setLongitude(73.7336);
        } else {
            // Default Hyderabad coordinates (GMC Balayogi Stadium)
            e.setLatitude(17.4475);
            e.setLongitude(78.3496);
        }
    }
}
