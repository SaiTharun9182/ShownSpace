package com.movieevent.booking.bridge;

import com.movieevent.booking.entity.*;
import com.movieevent.booking.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Keeps the demo database usable: fills in missing theatre coordinates, creates seat
 * layouts for auditoriums that have none, and makes sure every day in the next week
 * has showtimes (old shows in the DB are in the past). Never touches existing shows.
 */
@Service
public class DemoDataService implements CommandLineRunner {

    private static final LocalTime[] SLOTS = {
            LocalTime.of(10, 0), LocalTime.of(13, 30), LocalTime.of(17, 0), LocalTime.of(20, 30)};
    private static final int[] PRICES = {150, 200, 250, 300};
    private static final String ROWS = "ABCDEFGHIJ";
    private static final int SEATS_PER_ROW = 12;

    private final TheatreRepository theatreRepo;
    private final AuditoriumRepository auditoriumRepo;
    private final SeatRepository seatRepo;
    private final MovieRepository movieRepo;
    private final MovieShowRepository showRepo;
    private final CouponRepository couponRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final NavigationNodeRepository nodeRepo;
    private final NavigationPathRepository pathRepo;
    private final IntervalScheduleRepository intervalRepo;

    public DemoDataService(TheatreRepository theatreRepo, AuditoriumRepository auditoriumRepo,
                           SeatRepository seatRepo, MovieRepository movieRepo, MovieShowRepository showRepo,
                           CouponRepository couponRepo, UserRepository userRepo,
                           PasswordEncoder passwordEncoder, NavigationNodeRepository nodeRepo,
                           NavigationPathRepository pathRepo, IntervalScheduleRepository intervalRepo) {
        this.couponRepo = couponRepo;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.nodeRepo = nodeRepo;
        this.pathRepo = pathRepo;
        this.intervalRepo = intervalRepo;
        this.theatreRepo = theatreRepo;
        this.auditoriumRepo = auditoriumRepo;
        this.seatRepo = seatRepo;
        this.movieRepo = movieRepo;
        this.showRepo = showRepo;
    }

    @Override
    @Transactional
    public void run(String... args) {
        try {
            prepare();
            for (int i = 0; i < 7; i++) ensureShows(LocalDate.now().plusDays(i));
            System.out.println("[DemoData] theatres/seats/showtimes ready for the next 7 days");
            seedExtras();
        } catch (Exception e) {
            System.err.println("[DemoData] skipped: " + e.getMessage());
        }
    }

    @Transactional
    public void prepare() {
        for (Theatre t : theatreRepo.findAll()) {
            if (t.getLatitude() == null || t.getLongitude() == null) {
                double[] c = coords(t);
                t.setLatitude(c[0]);
                t.setLongitude(c[1]);
                theatreRepo.save(t);
            }
        }
        for (Auditorium a : auditoriumRepo.findAll()) {
            if (!a.isActive()) continue;
            if (seatRepo.findByAuditorium_IdAndActiveTrueOrderByRowLabelAscSeatNumberAsc(a.getId()).isEmpty()) {
                for (int r = 0; r < ROWS.length(); r++) {
                    String cat = r < 4 ? "REGULAR" : r < 8 ? "PREMIUM" : "VIP";
                    for (int n = 1; n <= SEATS_PER_ROW; n++) {
                        Seat s = new Seat();
                        s.setAuditorium(a);
                        s.setRowLabel(String.valueOf(ROWS.charAt(r)));
                        s.setSeatNumber(n);
                        s.setCategory(cat);
                        s.setActive(true);
                        seatRepo.save(s);
                    }
                }
                a.setTotalSeats(ROWS.length() * SEATS_PER_ROW);
                auditoriumRepo.save(a);
            }
        }
    }

    /** Creates showtimes for the given date in every auditorium that has none that day. */
    @Transactional
    public void ensureShows(LocalDate date) {
        if (date.isBefore(LocalDate.now())) return;
        // only films that have already released on that date get showtimes
        List<Movie> movies = new ArrayList<>();
        for (Movie mv : movieRepo.findByActiveTrue()) {
            if (mv.getReleaseDate() == null || !mv.getReleaseDate().isAfter(date)) movies.add(mv);
        }
        movies.sort(Comparator.comparing(Movie::getId));
        if (movies.isEmpty()) return;

        List<Auditorium> auds = new ArrayList<>();
        for (Auditorium a : auditoriumRepo.findAll()) {
            if (a.isActive() && a.getTheatre() != null && a.getTheatre().isActive()) auds.add(a);
        }
        auds.sort(Comparator.comparing(Auditorium::getId));

        for (int j = 0; j < auds.size(); j++) {
            Auditorium a = auds.get(j);
            if (!showRepo.findByAuditorium_IdAndShowDateAndActiveTrue(a.getId(), date).isEmpty()) continue;
            for (int k = 0; k < SLOTS.length; k++) {
                // spread every film over the auditoriums, shifting by day so all films get shows
                Movie m = movies.get((j * SLOTS.length + k + date.getDayOfYear()) % movies.size());
                int dur = m.getDurationMinutes() == null ? 150 : Math.min(m.getDurationMinutes(), 200);
                MovieShow s = new MovieShow();
                s.setMovie(m);
                s.setAuditorium(a);
                s.setShowDate(date);
                s.setStartTime(SLOTS[k]);
                s.setEndTime(SLOTS[k].plusMinutes(dur));
                s.setTicketPrice(new BigDecimal(PRICES[k]));
                s.setActive(true);
                s = showRepo.save(s);
                addInterval(s, dur);
            }
        }
    }

    private void addInterval(MovieShow show, int durationMinutes) {
        try {
            if (intervalRepo.findByShowId(show.getId()).isPresent()) return;
            IntervalSchedule i = new IntervalSchedule();
            i.setShowId(show.getId());
            i.setIntervalStartMinute(Math.max(1, durationMinutes / 2));
            i.setIntervalDurationMinutes(15);
            i.setEnabled(true);
            intervalRepo.save(i);
        } catch (Exception e) {
            System.err.println("[DemoData] interval skipped: " + e.getMessage());
        }
    }

    /** Sample coupons, an admin account and in-theatre navigation maps (only when missing). */
    @Transactional
    public void seedExtras() {
        try {
            if (couponRepo.count() == 0) {
                Object[][] cp = {
                        {"WELCOME10", "10% off your first booking", 10, 200},
                        {"CINEMA20", "20% off on orders above 500", 20, 500}};
                for (Object[] c : cp) {
                    Coupon x = new Coupon();
                    x.setCode((String) c[0]);
                    x.setDescription((String) c[1]);
                    x.setDiscountPercent(new BigDecimal((Integer) c[2]));
                    x.setMinimumAmount(new BigDecimal((Integer) c[3]));
                    x.setValidFrom(LocalDateTime.now().minusDays(1));
                    x.setValidUntil(LocalDateTime.now().plusYears(1));
                    x.setUsageLimit(1000);
                    x.setUsageCount(0);
                    x.setActive(true);
                    couponRepo.save(x);
                }
            }
        } catch (Exception e) {
            System.err.println("[DemoData] coupons skipped: " + e.getMessage());
        }
        try {
            if (!userRepo.existsByMobileNumber("9999999999")) {
                User u = new User();
                u.setFullName("Tendy & Trendy Admin");
                u.setMobileNumber("9999999999");
                u.setPassword(passwordEncoder.encode("Admin@12345"));
                u.setRole("ADMIN");
                userRepo.save(u);
                System.out.println("[DemoData] admin account created: 9999999999 / Admin@12345");
            }
        } catch (Exception e) {
            System.err.println("[DemoData] admin skipped: " + e.getMessage());
        }
        try {
            for (Theatre t : theatreRepo.findAll()) {
                if (!t.isActive() || !nodeRepo.findByTheatreIdAndActiveTrue(t.getId()).isEmpty()) continue;
                NavigationNode entrance = node(t, null, "Main Entrance", "ENTRANCE", 0, 0, "Street-level entrance");
                NavigationNode counter = node(t, null, "Ticket Counter", "TICKET_COUNTER", 10, 0, "Collect or buy tickets");
                NavigationNode food = node(t, null, "Food Court", "FOOD_COURT", 20, 5, "Snacks and beverages");
                NavigationNode rest = node(t, null, "Restrooms", "RESTROOM", 25, 0, "Restrooms and baby care");
                NavigationNode lift = node(t, null, "Lift", "LIFT", 15, 10, "Wheelchair accessible lift");
                path(t, entrance, counter, 10, true, "Straight ahead");
                path(t, counter, food, 11, true, "Wide corridor");
                path(t, food, rest, 7, true, "Past the food court");
                path(t, counter, lift, 11, true, "Lift lobby");
                int i = 0;
                for (Auditorium a : auditoriumRepo.findAll()) {
                    if (!a.isActive() || a.getTheatre() == null || !t.getId().equals(a.getTheatre().getId())) continue;
                    i++;
                    NavigationNode screen = node(t, a, a.getName(), "AUDITORIUM", 30, i * 10, "Entry to " + a.getName());
                    path(t, lift, screen, 16 + i, true, "Step-free via lift");
                    path(t, food, screen, 12 + i, false, "Via stairs");
                }
            }
        } catch (Exception e) {
            System.err.println("[DemoData] navigation skipped: " + e.getMessage());
        }
    }

    private NavigationNode node(Theatre t, Auditorium a, String name, String type, double x, double y, String desc) {
        NavigationNode n = new NavigationNode();
        n.setTheatre(t);
        n.setAuditorium(a);
        n.setName(name);
        n.setNodeType(type);
        n.setXCoordinate(x);
        n.setYCoordinate(y);
        n.setDescription(desc);
        n.setActive(true);
        return nodeRepo.save(n);
    }

    private void path(Theatre t, NavigationNode from, NavigationNode to, double dist, boolean accessible, String desc) {
        for (int k = 0; k < 2; k++) {
            NavigationPath p = new NavigationPath();
            p.setTheatre(t);
            p.setFromNode(k == 0 ? from : to);
            p.setToNode(k == 0 ? to : from);
            p.setDistance(dist);
            p.setAccessible(accessible);
            p.setActive(true);
            p.setDescription(desc);
            pathRepo.save(p);
        }
    }

    private static double[] coords(Theatre t) {
        String key = ((t.getArea() == null ? "" : t.getArea()) + " " + (t.getName() == null ? "" : t.getName())
                + " " + (t.getAddress() == null ? "" : t.getAddress())).toLowerCase();
        if (key.contains("gachibowli")) return new double[]{17.4563, 78.3615};
        if (key.contains("kondapur")) return new double[]{17.4600, 78.3640};
        if (key.contains("hitech") || key.contains("hitec")) return new double[]{17.4435, 78.3772};
        if (key.contains("kukatpally")) return new double[]{17.4948, 78.3996};
        if (key.contains("uppal")) return new double[]{17.4058, 78.5591};
        if (key.contains("lb nagar")) return new double[]{17.3457, 78.5522};
        long id = t.getId() == null ? 0 : t.getId();
        return new double[]{17.385 + (id % 5) * 0.01, 78.4867 + (id % 5) * 0.01};
    }
}
