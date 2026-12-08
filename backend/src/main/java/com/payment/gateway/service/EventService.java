package com.payment.gateway.service;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.EventEntity;
import com.payment.gateway.repository.EventRepository;

@Service
public class EventService {

    private static final Logger logger = LoggerFactory.getLogger(EventService.class);
    private final EventRepository eventRepository;
    private final ObjectMapper objectMapper;

    public EventService(EventRepository eventRepository, ObjectMapper objectMapper) {
        this.eventRepository = eventRepository;
        this.objectMapper = objectMapper;
    }

    public List<Map<String, Object>> getAllEvents(
            String city, String category, String search, String sort,
            String priceRange, String format, String language, String date) {

        List<EventEntity> all = eventRepository.findByActiveTrue();
        List<Map<String, Object>> list = all.stream()
                .map(this::toMap)
                .collect(Collectors.toList());

        if (city != null && !city.isBlank() && !city.equalsIgnoreCase("all")) {
            String qCity = city.trim().toLowerCase(Locale.ROOT);
            list = list.stream()
                    .filter(e -> e.get("city") != null && e.get("city").toString().toLowerCase(Locale.ROOT).equals(qCity))
                    .collect(Collectors.toList());
        }

        if (category != null && !category.isBlank() && !category.equalsIgnoreCase("all")) {
            String qCat = category.trim().toLowerCase(Locale.ROOT);
            list = list.stream()
                    .filter(e -> {
                        Object catObj = e.get("category");
                        if (catObj instanceof Map) {
                            Object slug = ((Map<?, ?>) catObj).get("slug");
                            return slug != null && slug.toString().toLowerCase(Locale.ROOT).equals(qCat);
                        }
                        return false;
                    })
                    .collect(Collectors.toList());
        }

        if (language != null && !language.isBlank() && !language.equalsIgnoreCase("all")) {
            String qLang = language.trim().toLowerCase(Locale.ROOT);
            list = list.stream()
                    .filter(e -> e.get("language") != null && e.get("language").toString().toLowerCase(Locale.ROOT).contains(qLang))
                    .collect(Collectors.toList());
        }

        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase(Locale.ROOT);
            list = list.stream()
                    .filter(e -> {
                        String title = String.valueOf(e.getOrDefault("title", "")).toLowerCase(Locale.ROOT);
                        String venue = String.valueOf(e.getOrDefault("venue", "")).toLowerCase(Locale.ROOT);
                        String neighborhood = String.valueOf(e.getOrDefault("neighborhood", "")).toLowerCase(Locale.ROOT);
                        return title.contains(q) || venue.contains(q) || neighborhood.contains(q);
                    })
                    .collect(Collectors.toList());
        }

        if (priceRange != null && !priceRange.isBlank()) {
            if ("free".equalsIgnoreCase(priceRange)) {
                list = list.stream().filter(e -> Boolean.TRUE.equals(e.get("isFree")) || getStartingPriceNum(e) == 0).collect(Collectors.toList());
            } else if ("under-1000".equalsIgnoreCase(priceRange)) {
                list = list.stream().filter(e -> getStartingPriceNum(e) > 0 && getStartingPriceNum(e) < 1000).collect(Collectors.toList());
            } else if ("1000-2500".equalsIgnoreCase(priceRange)) {
                list = list.stream().filter(e -> getStartingPriceNum(e) >= 1000 && getStartingPriceNum(e) <= 2500).collect(Collectors.toList());
            } else if ("above-2500".equalsIgnoreCase(priceRange)) {
                list = list.stream().filter(e -> getStartingPriceNum(e) > 2500).collect(Collectors.toList());
            }
        }

        // Sorting
        if (sort != null) {
            if ("price-low".equalsIgnoreCase(sort)) {
                list.sort(Comparator.comparingDouble(this::getStartingPriceNum));
            } else if ("price-high".equalsIgnoreCase(sort)) {
                list.sort((a, b) -> Double.compare(getStartingPriceNum(b), getStartingPriceNum(a)));
            } else if ("popularity".equalsIgnoreCase(sort)) {
                list.sort((a, b) -> {
                    int pA = ((Number) a.getOrDefault("interestedCount", 0)).intValue();
                    int pB = ((Number) b.getOrDefault("interestedCount", 0)).intValue();
                    return Integer.compare(pB, pA);
                });
            }
        }

        return list;
    }

    public Map<String, Object> getEventBySlug(String slug) {
        return eventRepository.findBySlug(slug)
                .map(this::toMap)
                .orElse(null);
    }

    public Map<String, Object> getEventById(String id) {
        return eventRepository.findById(id)
                .map(this::toMap)
                .orElse(null);
    }

    public List<Map<String, Object>> getFeaturedEvents() {
        return eventRepository.findByFeaturedTrueAndActiveTrue().stream()
                .map(this::toMap)
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getRelatedEvents(String currentId, String categorySlug, String city) {
        return eventRepository.findByActiveTrue().stream()
                .filter(e -> !e.getId().equals(currentId))
                .filter(e -> (categorySlug != null && categorySlug.equalsIgnoreCase(e.getCategorySlug()))
                        || (city != null && city.equalsIgnoreCase(e.getCity())))
                .limit(4)
                .map(this::toMap)
                .collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deductCapacity(String eventId, int quantity) {
        deductTierSeatsAndCapacity(eventId, null, quantity);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deductTierSeatsAndCapacity(String eventId, String tierId, int quantity) {
        if (eventId == null || quantity <= 0) return;
        Optional<EventEntity> opt = eventRepository.findById(eventId);
        if (opt.isEmpty()) {
            opt = eventRepository.findBySlug(eventId);
        }
        opt.ifPresent(event -> {
            int current = event.getAvailableCapacity() != null ? event.getAvailableCapacity() : 5000;
            int updated = Math.max(0, current - quantity);
            event.setAvailableCapacity(updated);
            if (updated == 0) {
                event.setBookingStatus("sold_out");
            }

            // Deduct specific tier seats in ticketTiersJson
            if (tierId != null && event.getTicketTiersJson() != null && objectMapper != null) {
                try {
                    List<Map<String, Object>> tiers = objectMapper.readValue(
                            event.getTicketTiersJson(),
                            new TypeReference<List<Map<String, Object>>>() {}
                    );
                    for (Map<String, Object> tier : tiers) {
                        if (tierId.equalsIgnoreCase(String.valueOf(tier.get("id")))) {
                            int seats = 0;
                            if (tier.get("availableSeats") instanceof Number) {
                                seats = ((Number) tier.get("availableSeats")).intValue();
                            }
                            int newSeats = Math.max(0, seats - quantity);
                            tier.put("availableSeats", newSeats);
                            if (newSeats == 0) {
                                tier.put("badge", "Sold Out");
                            } else if (newSeats <= 5) {
                                tier.put("badge", "Only " + newSeats + " Left!");
                            }
                            logger.info("Deducted tier seats for event {} tier {}: {} -> {}", eventId, tierId, seats, newSeats);
                            break;
                        }
                    }
                    event.setTicketTiersJson(objectMapper.writeValueAsString(tiers));
                } catch (Exception ex) {
                    logger.warn("Failed updating tier seats json: {}", ex.getMessage());
                }
            }

            eventRepository.save(event);
            logger.info("Updated capacity for event {}: {} -> {}", eventId, current, updated);
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void restoreTierSeatsAndCapacity(String eventId, String tierId, int quantity) {
        if (eventId == null || quantity <= 0) return;
        Optional<EventEntity> opt = eventRepository.findById(eventId);
        if (opt.isEmpty()) {
            opt = eventRepository.findBySlug(eventId);
        }
        opt.ifPresent(event -> {
            int current = event.getAvailableCapacity() != null ? event.getAvailableCapacity() : 0;
            int total = event.getTotalCapacity() != null ? event.getTotalCapacity() : 5000;
            int restoredCap = Math.min(total, current + quantity);
            event.setAvailableCapacity(restoredCap);
            if (restoredCap > 0 && "sold_out".equalsIgnoreCase(event.getBookingStatus())) {
                event.setBookingStatus("available");
            }

            // Restore tier seats in ticketTiersJson
            if (tierId != null && event.getTicketTiersJson() != null && objectMapper != null) {
                try {
                    List<Map<String, Object>> tiers = objectMapper.readValue(
                            event.getTicketTiersJson(),
                            new TypeReference<List<Map<String, Object>>>() {}
                    );
                    for (Map<String, Object> tier : tiers) {
                        if (tierId.equalsIgnoreCase(String.valueOf(tier.get("id")))) {
                            int seats = 0;
                            if (tier.get("availableSeats") instanceof Number) {
                                seats = ((Number) tier.get("availableSeats")).intValue();
                            }
                            int newSeats = seats + quantity;
                            tier.put("availableSeats", newSeats);
                            if ("Sold Out".equalsIgnoreCase(String.valueOf(tier.get("badge")))) {
                                tier.put("badge", "Available");
                            }
                            logger.info("Restored tier seats for event {} tier {}: {} -> {}", eventId, tierId, seats, newSeats);
                            break;
                        }
                    }
                    event.setTicketTiersJson(objectMapper.writeValueAsString(tiers));
                } catch (Exception ex) {
                    logger.warn("Failed restoring tier seats json: {}", ex.getMessage());
                }
            }

            eventRepository.save(event);
            logger.info("Restored capacity for event {}: {} -> {}", eventId, current, restoredCap);
        });
    }

    public int getTierAvailableSeats(String eventId, String tierId) {
        if (eventId == null) return 0;
        Optional<EventEntity> opt = eventRepository.findById(eventId);
        if (opt.isEmpty()) {
            opt = eventRepository.findBySlug(eventId);
        }
        if (opt.isPresent()) {
            EventEntity event = opt.get();
            if (tierId != null && event.getTicketTiersJson() != null && objectMapper != null) {
                try {
                    List<Map<String, Object>> tiers = objectMapper.readValue(
                            event.getTicketTiersJson(),
                            new TypeReference<List<Map<String, Object>>>() {}
                    );
                    for (Map<String, Object> tier : tiers) {
                        if (tierId.equalsIgnoreCase(String.valueOf(tier.get("id")))) {
                            if (tier.get("availableSeats") instanceof Number) {
                                return ((Number) tier.get("availableSeats")).intValue();
                            }
                        }
                    }
                } catch (Exception ignored) {}
            }
            return event.getAvailableCapacity() != null ? event.getAvailableCapacity() : 0;
        }
        return 0;
    }

    private double getStartingPriceNum(Map<String, Object> e) {
        Object val = e.get("startingPrice");
        if (val instanceof Number) {
            return ((Number) val).doubleValue();
        }
        return 0.0;
    }

    public Map<String, Object> toMap(EventEntity entity) {
        if (entity == null) return null;
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("slug", entity.getSlug());
        map.put("title", entity.getTitle());

        Map<String, String> cat = new HashMap<>();
        cat.put("slug", entity.getCategorySlug());
        cat.put("name", entity.getCategoryName());
        map.put("category", cat);

        map.put("city", entity.getCity());
        map.put("neighborhood", entity.getNeighborhood() != null ? entity.getNeighborhood() : "");
        map.put("venue", entity.getVenue());
        map.put("address", entity.getAddress() != null ? entity.getAddress() : "");
        map.put("latitude", entity.getLatitude());
        map.put("longitude", entity.getLongitude());
        map.put("dateTime", entity.getDateTime() != null ? entity.getDateTime() : "");
        map.put("isoDate", entity.getIsoDate() != null ? entity.getIsoDate() : "");
        map.put("isRunningToday", entity.isRunningToday());
        map.put("duration", entity.getDuration() != null ? entity.getDuration() : "");
        map.put("ageRestriction", entity.getAgeRestriction() != null ? entity.getAgeRestriction() : "");
        map.put("language", entity.getLanguage() != null ? entity.getLanguage() : "");
        map.put("startingPrice", entity.getStartingPrice() != null ? entity.getStartingPrice().intValue() : 0);
        map.put("isFree", entity.isFree());
        map.put("squadBookingEnabled", entity.isSquadBookingEnabled());
        map.put("bookingStatus", entity.getBookingStatus() != null ? entity.getBookingStatus() : "available");
        map.put("featured", entity.isFeatured());
        map.put("promoted", entity.isPromoted());
        map.put("sampleAvailability", entity.getSampleAvailability() != null ? entity.getSampleAvailability() : "");
        map.put("interestedCount", entity.getInterestedCount() != null ? entity.getInterestedCount() : 0);
        map.put("posterUrl", entity.getPosterUrl() != null ? entity.getPosterUrl() : "");
        map.put("bannerUrl", entity.getBannerUrl() != null ? entity.getBannerUrl() : "");
        map.put("description", entity.getDescription() != null ? entity.getDescription() : "");
        map.put("totalCapacity", entity.getTotalCapacity());
        map.put("availableCapacity", entity.getAvailableCapacity());

        map.put("tags", parseJsonList(entity.getTagsJson()));
        map.put("gallery", parseJsonList(entity.getGalleryJson()));
        map.put("highlights", parseJsonList(entity.getHighlightsJson()));
        map.put("performers", parseJsonList(entity.getPerformersJson()));
        List<?> ticketList = parseJsonList(entity.getTicketTiersJson());
        map.put("ticketTypes", ticketList);
        map.put("ticketTiers", ticketList);

        map.put("schedule", parseJsonList(entity.getScheduleJson()));
        map.put("venueFacilities", parseJsonList(entity.getVenueDetailsJson()));
        map.put("venueDetails", parseJsonObject(entity.getVenueDetailsJson()));
        map.put("faqs", parseJsonList(entity.getFaqsJson()));

        return map;
    }

    private List<?> parseJsonList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<Object>>() {});
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    private Map<?, ?> parseJsonObject(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            return Collections.emptyMap();
        }
    }
}
