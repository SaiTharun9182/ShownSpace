package com.movieevent.booking.bridge;

import com.movieevent.booking.entity.*;
import com.movieevent.booking.repository.*;
import com.movieevent.booking.service.CouponService;
import com.movieevent.booking.service.ShowSeatService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Adapter that exposes the JSON contract expected by the React frontend
 * (see frontend/src/types/index.ts) on top of the existing backend entities.
 * Mounted under /api/web: browsing is public, booking requires a logged-in user (JWT).
 */
@RestController
@RequestMapping("/api/web")
public class WebBridgeController {

    private static final double DEFAULT_LAT = 17.385;
    private static final double DEFAULT_LON = 78.4867;
    private static final BigDecimal SNACK_COMBO_PRICE = new BigDecimal("250");

    private final MovieRepository movieRepo;
    private final TheatreRepository theatreRepo;
    private final MovieShowRepository showRepo;
    private final ShowSeatRepository showSeatRepo;
    private final BookingRepository bookingRepo;
    private final BookingSeatRepository bookingSeatRepo;
    private final ShowSeatService showSeatService;
    private final DemoDataService demoData;
    private final CouponService couponService;

    public WebBridgeController(MovieRepository movieRepo, TheatreRepository theatreRepo,
                               MovieShowRepository showRepo, ShowSeatRepository showSeatRepo,
                               BookingRepository bookingRepo, BookingSeatRepository bookingSeatRepo,
                               ShowSeatService showSeatService, DemoDataService demoData,
                               CouponService couponService) {
        this.demoData = demoData;
        this.couponService = couponService;
        this.movieRepo = movieRepo;
        this.theatreRepo = theatreRepo;
        this.showRepo = showRepo;
        this.showSeatRepo = showSeatRepo;
        this.bookingRepo = bookingRepo;
        this.bookingSeatRepo = bookingSeatRepo;
        this.showSeatService = showSeatService;
    }

    // ---------------- Movies ----------------

    @GetMapping("/movies")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> movies(@RequestParam(required = false) String language,
                                            @RequestParam(required = false) String genre) {
        return movieRepo.findByActiveTrue().stream()
                .filter(m -> language == null || language.isBlank() || eq(m.getLanguage(), language))
                .filter(m -> genre == null || genre.isBlank() || contains(m.getGenre(), genre))
                .map(this::movieDto).collect(Collectors.toList());
    }

    @GetMapping("/movies/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> movie(@PathVariable Long id) {
        return movieDto(movieRepo.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found")));
    }

    @GetMapping("/movies/{id}/theatres")
    @Transactional
    public List<Map<String, Object>> theatresForMovie(@PathVariable Long id,
                                                      @RequestParam(required = false) String date,
                                                      @RequestParam(required = false) String city) {
        LocalDate d = (date == null || date.isBlank()) ? null : LocalDate.parse(date);
        if (d != null) demoData.ensureShows(d);
        Movie movie = movieRepo.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Movie not found"));

        Map<Long, List<MovieShow>> byTheatre = new LinkedHashMap<>();
        for (MovieShow s : showRepo.findByMovie_IdAndActiveTrue(id)) {
            if (d != null && !d.equals(s.getShowDate())) continue;
            Theatre t = s.getAuditorium().getTheatre();
            if (!t.isActive()) continue;
            if (city != null && !city.isBlank() && !eq(t.getCity(), city)) continue;
            byTheatre.computeIfAbsent(t.getId(), k -> new ArrayList<>()).add(s);
        }

        List<Map<String, Object>> out = new ArrayList<>();
        for (List<MovieShow> shows : byTheatre.values()) {
            shows.sort(Comparator.comparing(MovieShow::getStartTime));
            Theatre t = shows.get(0).getAuditorium().getTheatre();
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("theatreId", t.getId());
            m.put("theatreName", t.getName());
            m.put("city", t.getCity());
            m.put("address", t.getAddress());
            m.put("latitude", lat(t));
            m.put("longitude", lon(t));
            m.put("amenities", "Parking,Food Court,M-Ticket");
            m.put("cancellationAvailable", t.isCancellationAllowed());
            m.put("shows", shows.stream().map(s -> showDto(s, movie)).collect(Collectors.toList()));
            out.add(m);
        }
        return out;
    }

    // ---------------- Theatres ----------------

    @GetMapping("/theatres")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> theatres(@RequestParam(required = false) String city) {
        List<Theatre> list = (city == null || city.isBlank())
                ? theatreRepo.findByActiveTrue()
                : theatreRepo.findByCityIgnoreCaseAndActiveTrue(city);
        return list.stream().map(t -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", t.getId());
            m.put("name", t.getName());
            m.put("city", t.getCity());
            m.put("address", t.getAddress());
            m.put("latitude", lat(t));
            m.put("longitude", lon(t));
            m.put("amenities", "Parking,Food Court,M-Ticket");
            m.put("cancellationAvailable", t.isCancellationAllowed());
            return m;
        }).collect(Collectors.toList());
    }

    // ---------------- Seats ----------------

    @GetMapping("/shows/{showId}/seats")
    @Transactional
    public Map<String, Object> seats(@PathVariable Long showId) {
        MovieShow show = showRepo.findById(showId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));

        List<ShowSeat> seats = showSeatRepo.findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(showId);
        if (seats.isEmpty()) {
            showSeatService.initializeSeatsForShow(showId);
            seats = showSeatRepo.findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(showId);
        }

        BigDecimal base = price(show);
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> seatList = new ArrayList<>();
        for (ShowSeat ss : seats) {
            Seat s = ss.getSeat();
            String tier = tier(s.getCategory());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", ss.getId());
            m.put("seatNumber", seatLabel(s));
            m.put("rowName", s.getRowLabel());
            m.put("seatIndex", s.getSeatNumber());
            m.put("tier", tier);
            m.put("price", tierPrice(base, tier));
            m.put("status", isFree(ss, now) ? "AVAILABLE" : "SOLD");
            seatList.add(m);
        }

        Theatre t = show.getAuditorium().getTheatre();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("showId", show.getId());
        out.put("movieTitle", show.getMovie().getTitle());
        out.put("moviePosterUrl", show.getMovie().getPosterUrl());
        out.put("theatreName", t.getName());
        out.put("screenName", show.getAuditorium().getName());
        out.put("showDate", String.valueOf(show.getShowDate()));
        out.put("showTime", hhmm(show));
        out.put("format", "2D");
        out.put("seats", seatList);
        Map<String, Object> tp = new LinkedHashMap<>();
        for (String tier : List.of("CLASSIC", "PRIME", "RECLINER")) tp.put(tier, tierPrice(base, tier));
        out.put("tierPrices", tp);
        return out;
    }

    // ---------------- Bookings (guest checkout) ----------------

    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createBooking(@RequestBody Map<String, Object> req,
                                             Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to book tickets");
        }
        Long showId = req.get("showId") == null ? null : Long.valueOf(String.valueOf(req.get("showId")));
        Object rawSeats = req.get("seatNumbers");
        String name = str(req.get("customerName"));
        if (showId == null || !(rawSeats instanceof List<?> seatNums) || seatNums.isEmpty() || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "showId, seatNumbers and customerName are required");
        }

        MovieShow show = showRepo.findById(showId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Show not found"));

        Map<String, ShowSeat> byLabel = new HashMap<>();
        for (ShowSeat ss : showSeatRepo.findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(showId)) {
            byLabel.put(seatLabel(ss.getSeat()), ss);
        }

        BigDecimal base = price(show);
        LocalDateTime now = LocalDateTime.now();
        List<ShowSeat> chosen = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        List<String> labels = new ArrayList<>();

        String mobile = authentication.getName(); // booking belongs to the logged-in user
        LocalDateTime holdUntil = now.plusMinutes(5);

        for (Object o : seatNums) {
            String label = String.valueOf(o);
            ShowSeat candidate = byLabel.get(label);
            if (candidate == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seat " + label + " does not exist");
            }
            ShowSeat locked = showSeatRepo.findByIdForUpdate(candidate.getId()).orElseThrow();
            boolean heldByMe = "HELD".equalsIgnoreCase(locked.getStatus())
                    && mobile.equals(locked.getHeldByMobile())
                    && locked.getHoldExpiresAt() != null
                    && locked.getHoldExpiresAt().isAfter(now);
            if (!heldByMe && !isFree(locked, now)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + label + " is no longer available");
            }
            chosen.add(locked);
            labels.add(label);
            total = total.add(tierPrice(base, tier(locked.getSeat().getCategory())));
        }

        // Optional coupon: discount applies to the seat subtotal and counts as one use
        BigDecimal discount = BigDecimal.ZERO;
        String couponCode = str(req.get("couponCode"));
        if (!couponCode.isBlank()) {
            discount = couponService.redeem(couponCode, total);
        }
        BigDecimal payable = total.subtract(discount);

        BigDecimal snacks = req.get("snacksIncluded") != null && Boolean.parseBoolean(String.valueOf(req.get("snacksIncluded")))
                ? SNACK_COMBO_PRICE : BigDecimal.ZERO;
        BigDecimal fee = payable.multiply(new BigDecimal("0.05")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grand = payable.add(snacks).add(fee);

        String phone = str(req.get("customerPhone"));

        // The booking stays PENDING and the seats stay HELD until the payment is confirmed
        // through POST /api/payments/demo/{reference}/confirm
        Booking b = new Booking();
        b.setBookingReference("BK-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase());
        b.setMobileNumber(mobile);
        b.setMovieShow(show);
        b.setTotalSeats(chosen.size());
        b.setTotalAmount(grand);
        b.setStatus("PENDING");
        b = bookingRepo.save(b);

        for (ShowSeat ss : chosen) {
            ss.setStatus("HELD");
            ss.setHeldByMobile(mobile);
            ss.setHoldExpiresAt(holdUntil);
            showSeatRepo.save(ss);
            BookingSeat bs = new BookingSeat();
            bs.setBooking(b);
            bs.setShowSeat(ss);
            bookingSeatRepo.save(bs);
        }

        Theatre t = show.getAuditorium().getTheatre();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("bookingId", b.getId());
        out.put("bookingCode", b.getBookingReference());
        out.put("showId", show.getId());
        out.put("movieTitle", show.getMovie().getTitle());
        out.put("moviePosterUrl", show.getMovie().getPosterUrl());
        out.put("theatreName", t.getName());
        out.put("theatreId", t.getId());
        out.put("theatreCity", t.getCity());
        out.put("theatreAddress", t.getAddress());
        out.put("theatreLatitude", lat(t));
        out.put("theatreLongitude", lon(t));
        out.put("showDate", String.valueOf(show.getShowDate()));
        out.put("showTime", hhmm(show));
        out.put("screenName", show.getAuditorium().getName());
        out.put("format", "2D");
        out.put("customerName", name);
        out.put("customerEmail", str(req.get("customerEmail")));
        out.put("customerPhone", phone);
        out.put("seatNumbers", String.join(", ", labels));
        out.put("totalAmount", grand);
        out.put("convenienceFee", fee);
        out.put("bookingTime", LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME));
        out.put("status", "PENDING");
        out.put("discountAmount", discount);
        out.put("holdExpiresAt", holdUntil.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME));
        out.put("qrCodeData", "BOOKING:" + b.getBookingReference() + "|SHOW:" + show.getId() + "|SEATS:" + String.join(",", labels));
        return out;
    }

    // ---------------- helpers ----------------

    private Map<String, Object> movieDto(Movie m) {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("id", m.getId());
        d.put("title", m.getTitle());
        d.put("synopsis", m.getDescription() == null ? "" : m.getDescription());
        d.put("posterUrl", m.getPosterUrl() == null ? "" : m.getPosterUrl());
        d.put("backdropUrl", m.getPosterUrl() == null ? "" : m.getPosterUrl());
        d.put("genre", m.getGenre() == null ? "" : m.getGenre());
        d.put("certification", m.getCertificate() == null ? "U/A" : m.getCertificate());
        d.put("language", m.getLanguage() == null ? "" : m.getLanguage());
        d.put("durationMinutes", m.getDurationMinutes());
        d.put("rating", 8.0);
        d.put("votesCount", 1000);
        d.put("releaseDate", m.getReleaseDate() == null ? "" : m.getReleaseDate().toString());
        d.put("formats", "2D");
        return d;
    }

    private Map<String, Object> showDto(MovieShow s, Movie movie) {
        Theatre t = s.getAuditorium().getTheatre();
        List<ShowSeat> seats = showSeatRepo.findByMovieShow_IdOrderBySeat_RowLabelAscSeat_SeatNumberAsc(s.getId());
        int total = seats.isEmpty()
                ? (s.getAuditorium().getTotalSeats() == null ? 0 : s.getAuditorium().getTotalSeats())
                : seats.size();
        LocalDateTime now = LocalDateTime.now();
        int available = seats.isEmpty() ? total : (int) seats.stream().filter(x -> isFree(x, now)).count();
        double ratio = total == 0 ? 1.0 : (double) available / total;
        String status = ratio < 0.2 ? "ALMOST_FULL" : ratio < 0.5 ? "FILLING_FAST" : "AVAILABLE";

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("movieId", movie.getId());
        m.put("movieTitle", movie.getTitle());
        m.put("theatreId", t.getId());
        m.put("theatreName", t.getName());
        m.put("theatreAddress", t.getAddress());
        m.put("theatreLatitude", lat(t));
        m.put("theatreLongitude", lon(t));
        m.put("showDate", String.valueOf(s.getShowDate()));
        m.put("showTime", hhmm(s));
        m.put("screenName", s.getAuditorium().getName());
        m.put("format", "2D");
        m.put("basePrice", price(s));
        m.put("totalSeats", total);
        m.put("availableSeats", available);
        m.put("statusCategory", status);
        return m;
    }

    private static boolean isFree(ShowSeat ss, LocalDateTime now) {
        String st = ss.getStatus();
        if ("AVAILABLE".equalsIgnoreCase(st)) return true;
        return "HELD".equalsIgnoreCase(st) && ss.getHoldExpiresAt() != null && ss.getHoldExpiresAt().isBefore(now);
    }

    private static String seatLabel(Seat s) { return s.getRowLabel() + s.getSeatNumber(); }

    private static String tier(String category) {
        String c = category == null ? "" : category.toUpperCase();
        if (c.contains("VIP") || c.contains("RECLINER") || c.contains("LUXURY")) return "RECLINER";
        if (c.contains("PREMIUM") || c.contains("PRIME") || c.contains("GOLD")) return "PRIME";
        return "CLASSIC";
    }

    private static BigDecimal tierPrice(BigDecimal base, String tier) {
        BigDecimal mult = switch (tier) {
            case "RECLINER" -> new BigDecimal("1.8");
            case "PRIME" -> new BigDecimal("1.3");
            default -> BigDecimal.ONE;
        };
        return base.multiply(mult).setScale(0, RoundingMode.HALF_UP);
    }

    private static BigDecimal price(MovieShow s) {
        return s.getTicketPrice() == null ? new BigDecimal("200") : s.getTicketPrice();
    }

    private static String hhmm(MovieShow s) {
        return s.getStartTime() == null ? "00:00" : s.getStartTime().format(DateTimeFormatter.ofPattern("HH:mm"));
    }

    private static double lat(Theatre t) { return t.getLatitude() == null ? DEFAULT_LAT : t.getLatitude(); }
    private static double lon(Theatre t) { return t.getLongitude() == null ? DEFAULT_LON : t.getLongitude(); }
    private static boolean eq(String a, String b) { return a != null && a.equalsIgnoreCase(b); }
    private static boolean contains(String a, String b) { return a != null && a.toLowerCase().contains(b.toLowerCase()); }
    private static String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
}
