package com.movieevent.booking.catalog;

import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.repository.BookingRepository;
import com.movieevent.booking.repository.MovieRepository;
import com.movieevent.booking.repository.MovieShowRepository;
import org.springframework.core.annotation.Order;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Replaces the old demo movies (Interstellar, Inception, "Security Test Movie", ...) with the films
 * that are actually running in Hyderabad cinemas (list checked on 29 Oct 2026 against public
 * listings such as District/BookMyShow-style trending lists and box-office trackers).
 *
 * Behaviour
 *  - First start after this update: every movie that is not in the list below is switched to
 *    inactive (nothing is deleted, old bookings keep working) and their future shows that have no
 *    bookings are switched off so DemoDataService can create fresh shows for the real films.
 *  - Every start: any film from the list that is missing is inserted (matched by title), so editing
 *    this list and restarting is enough to add a title. Movies you add later in the Admin panel are
 *    never touched.
 *
 * Runs before DemoDataService (which builds the showtimes).
 */
@Service
@Order(1)
public class RealMovieCatalogService implements CommandLineRunner {

    /** title, language, genre, certificate, minutes, release date, synopsis, poster URL (blank = title fallback) */
    private static final String[][] CATALOG = {
            {"Jailer 2", "Tamil", "Action, Drama", "UA16+", "165", "2026-10-15",
                    "Rajinikanth returns as Muthuvel Pandian, the quiet retired jailer, with old enemies closing in after the events of the first film. Directed by Nelson.",
                    "https://image.tmdb.org/t/p/w500/upwdEyhhYZ7pT2hD535fr2MGfpx.jpg"},
            {"Ranabaali", "Telugu", "Period, Action", "UA", "170", "2026-10-16",
                    "Vijay Deverakonda leads a village uprising against colonial rule in British-ruled South India, with Rashmika Mandanna by his side.", ""},
            {"Drishyam: The Conclusion", "Hindi", "Drama, Mystery, Thriller", "UA16+", "150", "2026-10-02",
                    "Ajay Devgn, Tabu and Jaideep Ahlawat star in the final chapter of the Drishyam saga, as a family guarding a dark secret faces its last reckoning.",
                    "https://image.tmdb.org/t/p/w500/7T62GSduOWDMB0gGDBs9pmtLTSB.jpg"},
            {"Prahaar: The Untold Story of Ujjwal Nikam", "Hindi", "Courtroom Drama", "UA16+", "145", "2026-10-16",
                    "Rajkummar Rao plays special public prosecutor Ujjwal Nikam in a dramatised account of the 26/11 Kasab trial.",
                    "https://image.tmdb.org/t/p/w500/wTrBTNfHHmpPwiB9rpn0tGbSW1m.jpg"},
            {"Nayyi Navelli", "Hindi", "Comedy, Supernatural", "UA16+", "130", "2026-10-16",
                    "A mysterious bride joins a Meerut family, and her brother-in-law suspects something otherworldly hides behind her charm.",
                    "https://image.tmdb.org/t/p/w500/aZEKuzGt7ObqoKjTM4kcMd0klYy.jpg"},
            {"Udta Teer", "Hindi", "Spy Comedy", "UA13+", "140", "2026-10-23",
                    "A spy comedy starring Ayushmann Khurrana and Sara Ali Khan.", ""},
            {"Street Fighter", "English", "Action, Martial Arts", "UA", "120", "2026-10-16",
                    "Ryu and Ken are pulled back into combat when Chun-Li recruits them for a fighting tournament, based on the video game.",
                    "https://image.tmdb.org/t/p/w500/8nP4lF51Ea861YfHEEqhZBLYv3e.jpg"},
            {"Clayface", "English", "Horror, Sci-Fi", "A", "105", "2026-10-23",
                    "DC Studios' horror take on the shape-shifting villain Clayface.",
                    "https://image.tmdb.org/t/p/w500/9l1NuFjel2j89hiuiJbsxfblqjy.jpg"},
            {"Tom and Jerry: Forbidden Compass", "English", "Animation, Adventure, Comedy", "UA13+", "90", "2026-10-23",
                    "The classic cat-and-mouse duo return in a new animated adventure.", ""},
            {"Aadarsha Kutumbam House No: 47", "Telugu", "Action, Comedy", "UA", "150", "2026-10-30",
                    "Venkatesh stars in Trivikram Srinivas's family action comedy. Releases 30 Oct 2026.",
                    "https://image.tmdb.org/t/p/w500/1Z0ypXqSRWjnjPRVU6YiHwawsLC.jpg"},
            {"#Cult", "Telugu", "Action, Thriller", "UA", "135", "2026-10-30",
                    "Vishwak Sen directs and stars in a violent action thriller. Releases 30 Oct 2026.", ""},
    };

    private final MovieRepository movieRepo;
    private final MovieShowRepository showRepo;
    private final BookingRepository bookingRepo;

    public RealMovieCatalogService(MovieRepository movieRepo, MovieShowRepository showRepo, BookingRepository bookingRepo) {
        this.movieRepo = movieRepo;
        this.showRepo = showRepo;
        this.bookingRepo = bookingRepo;
    }

    @Override
    @Transactional
    public void run(String... args) {
        try {
            List<Movie> existing = movieRepo.findAll();
            Set<String> catalogTitles = new HashSet<>();
            for (String[] row : CATALOG) catalogTitles.add(key(row[0]));

            boolean firstRun = existing.stream().noneMatch(m -> catalogTitles.contains(key(m.getTitle())));
            if (firstRun) retireDemoMovies(existing, catalogTitles);

            int added = 0;
            int postersUpdated = 0;
            for (String[] row : CATALOG) {
                Movie movie = existing.stream().filter(m -> key(m.getTitle()).equals(key(row[0]))).findFirst().orElse(null);
                if (movie == null) {
                    movie = new Movie();
                    movie.setTitle(row[0]);
                    added++;
                } else if (movie.isActive()) {
                    if ((movie.getPosterUrl() == null || movie.getPosterUrl().isBlank())
                            && row[7] != null && !row[7].isBlank()) {
                        movie.setPosterUrl(row[7]);
                        movieRepo.save(movie);
                        postersUpdated++;
                    }
                    continue; // already there and active: keep any admin edits
                }
                movie.setLanguage(row[1]);
                movie.setGenre(row[2]);
                movie.setCertificate(row[3]);
                movie.setDurationMinutes(Integer.parseInt(row[4]));
                movie.setReleaseDate(LocalDate.parse(row[5]));
                movie.setDescription(row[6]);
                if (row[7] != null && !row[7].isBlank()) movie.setPosterUrl(row[7]);
                movie.setActive(true);
                movieRepo.save(movie);
            }
            System.out.println("[Catalog] real Hyderabad movie list ready (" + added + " added, "
                    + postersUpdated + " posters updated, firstRun=" + firstRun + ")");
        } catch (Exception e) {
            System.err.println("[Catalog] skipped: " + e.getMessage());
        }
    }

    private void retireDemoMovies(List<Movie> existing, Set<String> catalogTitles) {
        Set<Long> retired = new HashSet<>();
        for (Movie m : existing) {
            if (catalogTitles.contains(key(m.getTitle()))) continue;
            if (m.isActive()) {
                m.setActive(false);
                movieRepo.save(m);
            }
            retired.add(m.getId());
        }
        LocalDate today = LocalDate.now();
        int shows = 0;
        for (MovieShow s : showRepo.findByActiveTrue()) {
            if (s.getMovie() == null || !retired.contains(s.getMovie().getId())) continue;
            if (s.getShowDate() != null && s.getShowDate().isBefore(today)) continue;
            if (bookingRepo.existsByMovieShow_Id(s.getId())) continue; // keep shows that already have bookings
            s.setActive(false);
            showRepo.save(s);
            shows++;
        }
        System.out.println("[Catalog] retired " + retired.size() + " demo movies and " + shows + " of their future shows");
    }

    private static String key(String title) {
        return title == null ? "" : title.trim().toLowerCase(Locale.ROOT);
    }
}
