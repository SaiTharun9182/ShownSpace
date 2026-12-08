
package com.movieevent.booking.service;

import com.movieevent.booking.repository.UserRepository;
import com.movieevent.booking.repository.MovieRepository;
import com.movieevent.booking.repository.TheatreRepository;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.MovieShowRepository;
import com.movieevent.booking.repository.BookingRepository;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AdminDashboardService {

    private final UserRepository userRepository;
    private final MovieRepository movieRepository;
    private final TheatreRepository theatreRepository;
    private final AuditoriumRepository auditoriumRepository;
    private final MovieShowRepository movieShowRepository;
    private final BookingRepository bookingRepository;

    public AdminDashboardService(
            UserRepository userRepository,
            MovieRepository movieRepository,
            TheatreRepository theatreRepository,
            AuditoriumRepository auditoriumRepository,
            MovieShowRepository movieShowRepository,
            BookingRepository bookingRepository) {

        this.userRepository = userRepository;
        this.movieRepository = movieRepository;
        this.theatreRepository = theatreRepository;
        this.auditoriumRepository = auditoriumRepository;
        this.movieShowRepository = movieShowRepository;
        this.bookingRepository = bookingRepository;
    }

    public Map<String, Object> getDashboardSummary() {

        Map<String, Object> dashboard = new LinkedHashMap<>();

        dashboard.put("totalUsers", userRepository.count());
        dashboard.put("activeMovies", movieRepository.countByActiveTrue());
        dashboard.put("activeTheatres", theatreRepository.countByActiveTrue());
        dashboard.put("activeAuditoriums", auditoriumRepository.countByActiveTrue());
        dashboard.put("activeShows", movieShowRepository.countByActiveTrue());
        dashboard.put("totalBookings", bookingRepository.count());

        return dashboard;
    }
}
