
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.repository.BookingRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.web.bind.annotation.RequestParam;
@Service
public class MovieReminderService {

    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;

    public MovieReminderService(
            BookingRepository bookingRepository,
            NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void sendMovieReminders() {
        LocalDateTime now = LocalDateTime.now();

        System.out.println(
            "[MovieReminderService] Scheduler running at: " + now
        );

        sendShowReminders(now);
        sendIntervalStartReminders(now);
        sendIntervalEndReminders(now);
    }

    private void sendShowReminders(LocalDateTime now) {
        for (Booking booking :
                bookingRepository
                    .findByStatusIgnoreCaseAndShowReminderSentFalse(
                            "CONFIRMED")) {

            MovieShow show = booking.getMovieShow();

            if (show == null || !show.isActive()
                    || show.getShowDate() == null
                    || show.getStartTime() == null
                    || !show.getShowDate().equals(now.toLocalDate())) {
                continue;
            }

            LocalDateTime showStart = LocalDateTime.of(
                    show.getShowDate(), show.getStartTime());

            if (!now.isBefore(showStart.minusMinutes(20))
                    && now.isBefore(showStart)) {

                notificationService.createNotification(
                        booking.getMobileNumber(),
                        "Movie Starting Soon",
                        "Your movie starts at "
                                + show.getStartTime()
                                + ". Please arrive 20 minutes early.",
                        "SHOW_REMINDER");

                booking.setShowReminderSent(true);
                bookingRepository.save(booking);
            }
        }
    }

    private void sendIntervalStartReminders(LocalDateTime now) {
        for (Booking booking :
                bookingRepository
                    .findByStatusIgnoreCaseAndIntervalStartReminderSentFalse(
                            "CONFIRMED")) {

            MovieShow show = booking.getMovieShow();

            if (show == null || !show.isActive()
                    || show.getShowDate() == null
                    || show.getIntervalStartTime() == null) {
                continue;
            }

            LocalDateTime intervalStart = LocalDateTime.of(
                    show.getShowDate(), show.getIntervalStartTime());

            if (!now.isBefore(intervalStart.minusMinutes(5))
                    && now.isBefore(intervalStart)) {

                notificationService.createNotification(
                        booking.getMobileNumber(),
                        "Interval Starting Soon",
                        "Your movie interval starts at "
                                + show.getIntervalStartTime()
                                + ". It begins in approximately 5 minutes.",
                        "INTERVAL_START_REMINDER");

                booking.setIntervalStartReminderSent(true);
                bookingRepository.save(booking);
            }
        }
    }

    private void sendIntervalEndReminders(LocalDateTime now) {
        for (Booking booking :
                bookingRepository
                    .findByStatusIgnoreCaseAndIntervalEndReminderSentFalse(
                            "CONFIRMED")) {

            MovieShow show = booking.getMovieShow();

            if (show == null || !show.isActive()
                    || show.getShowDate() == null
                    || show.getIntervalEndTime() == null) {
                continue;
            }

            LocalDateTime intervalEnd = LocalDateTime.of(
                    show.getShowDate(), show.getIntervalEndTime());

            if (!now.isBefore(intervalEnd.minusMinutes(2))
                    && now.isBefore(intervalEnd)) {

                notificationService.createNotification(
                        booking.getMobileNumber(),
                        "Interval Ending Soon",
                        "Please return to your seat. The interval ends at "
                                + show.getIntervalEndTime()
                                + ", in approximately 2 minutes.",
                        "INTERVAL_END_REMINDER");

                booking.setIntervalEndReminderSent(true);
                bookingRepository.save(booking);
            }
        }
    }

    // Controlled test: creates test notifications without changing
    // the actual show times or the booking's reminder flags.
    @Transactional
    public List<String> testRemindersForBooking(
            Long bookingId,
            String customerMobile) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Booking not found: " + bookingId));

        if (booking.getMobileNumber() == null
                || !booking.getMobileNumber().equals(customerMobile)) {
            throw new SecurityException(
                    "You cannot test another customer's booking");
        }

        if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalStateException(
                    "Only confirmed bookings can be tested");
        }

        MovieShow show = booking.getMovieShow();

        if (show == null) {
            throw new IllegalStateException(
                    "Booking has no movie show");
        }

        List<String> results = new ArrayList<>();

        notificationService.createNotification(
                booking.getMobileNumber(),
                "TEST - Movie Starting Soon",
                "Test notification: your movie starts at "
                        + show.getStartTime()
                        + ". Please arrive 20 minutes early.",
                "SHOW_REMINDER_TEST");
        results.add("Show reminder test notification created");

        if (show.getIntervalStartTime() != null) {
            notificationService.createNotification(
                    booking.getMobileNumber(),
                    "TEST - Interval Starting Soon",
                    "Test notification: your interval starts at "
                            + show.getIntervalStartTime()
                            + ". It begins in approximately 5 minutes.",
                    "INTERVAL_START_REMINDER_TEST");
            results.add("Interval start test notification created");
        } else {
            results.add("Interval start skipped: no interval start time");
        }

        if (show.getIntervalEndTime() != null) {
            notificationService.createNotification(
                    booking.getMobileNumber(),
                    "TEST - Interval Ending Soon",
                    "Test notification: return to your seat. The interval ends at "
                            + show.getIntervalEndTime()
                            + ", in approximately 2 minutes.",
                    "INTERVAL_END_REMINDER_TEST");
            results.add("Interval end test notification created");
        } else {
            results.add("Interval end skipped: no interval end time");
        }

        return results;
    }
    

    // Temporary test: verifies reminder timing without creating notifications.
   public List<String> testReminderTiming(
           Long bookingId, String customerMobile) {

       Booking booking = bookingRepository.findById(bookingId)
               .orElseThrow(() ->
                       new IllegalArgumentException(
                               "Booking not found: " + bookingId));

       if (!booking.getMobileNumber().equals(customerMobile)) {
           throw new SecurityException(
                   "You are not authorized to test this booking");
       }

       if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
           throw new IllegalStateException(
                   "Only confirmed bookings can be tested");
       }

       MovieShow show = booking.getMovieShow();

       if (show == null
               || show.getShowDate() == null
               || show.getStartTime() == null
               || show.getIntervalStartTime() == null
               || show.getIntervalEndTime() == null) {
           throw new IllegalStateException(
                   "Show date, start time and both interval times are required");
       }

       LocalDateTime showStart = LocalDateTime.of(
               show.getShowDate(), show.getStartTime());

       LocalDateTime intervalStart = LocalDateTime.of(
               show.getShowDate(), show.getIntervalStartTime());

       LocalDateTime intervalEnd = LocalDateTime.of(
               show.getShowDate(), show.getIntervalEndTime());

       List<String> results = new ArrayList<>();

       LocalDateTime simulatedShowReminder =
               showStart.minusMinutes(10);

       LocalDateTime simulatedIntervalStartReminder =
               intervalStart.minusMinutes(3);

       LocalDateTime simulatedIntervalEndReminder =
               intervalEnd.minusMinutes(1);

       results.add("Movie reminder timing valid: "
               + (!simulatedShowReminder.isBefore(
                       showStart.minusMinutes(20))
               && simulatedShowReminder.isBefore(showStart)));

       results.add("Interval start timing valid: "
               + (!simulatedIntervalStartReminder.isBefore(
                       intervalStart.minusMinutes(5))
               && simulatedIntervalStartReminder.isBefore(intervalStart)));

       results.add("Interval end timing valid: "
               + (!simulatedIntervalEndReminder.isBefore(
                       intervalEnd.minusMinutes(2))
               && simulatedIntervalEndReminder.isBefore(intervalEnd)));

       return results;
   }
   

   // Controlled scheduler simulation for one confirmed booking.
   // This does not change the actual booking or reminder flags.
   @Transactional
   public List<String> simulateRemindersForBooking(
           Long bookingId,
           String customerMobile,
           LocalDateTime simulatedNow) {

       Booking booking = bookingRepository.findById(bookingId)
               .orElseThrow(() ->
                       new IllegalArgumentException(
                               "Booking not found: " + bookingId));

       if (booking.getMobileNumber() == null
               || !booking.getMobileNumber().equals(customerMobile)) {
           throw new SecurityException(
                   "You are not authorized to test this booking");
       }

       if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
           throw new IllegalStateException(
                   "Only confirmed bookings can be tested");
       }

       MovieShow show = booking.getMovieShow();

       if (show == null || !show.isActive()
               || show.getShowDate() == null) {
           throw new IllegalStateException(
                   "An active show with a valid show date is required");
       }

       if (!show.getShowDate().equals(simulatedNow.toLocalDate())) {
           throw new IllegalArgumentException(
                   "Simulated date must match the booking's show date: "
                           + show.getShowDate());
       }

       List<String> results = new ArrayList<>();

       // 1. Movie reminder: 20 minutes before the movie starts.
       if (show.getStartTime() != null) {
           LocalDateTime showStart = LocalDateTime.of(
                   show.getShowDate(), show.getStartTime());

           if (!simulatedNow.isBefore(showStart.minusMinutes(20))
                   && simulatedNow.isBefore(showStart)) {

               notificationService.createNotification(
                       booking.getMobileNumber(),
                       "SIMULATION - Movie Starting Soon",
                       "Simulated reminder: your movie starts at "
                               + show.getStartTime()
                               + ". Please arrive 20 minutes early.",
                       "SHOW_REMINDER");

               results.add("Movie reminder condition matched");
           }
       }

       // 2. Interval-start reminder: 5 minutes before the interval.
       if (show.getIntervalStartTime() != null) {
           LocalDateTime intervalStart = LocalDateTime.of(
                   show.getShowDate(), show.getIntervalStartTime());

           if (!simulatedNow.isBefore(
                   intervalStart.minusMinutes(5))
                   && simulatedNow.isBefore(intervalStart)) {

               notificationService.createNotification(
                       booking.getMobileNumber(),
                       "SIMULATION - Interval Starting Soon",
                       "Simulated reminder: your interval starts at "
                               + show.getIntervalStartTime()
                               + ". It begins in approximately 5 minutes.",
                       "INTERVAL_START_REMINDER");

               results.add("Interval-start reminder condition matched");
           }
       }

       // 3. Interval-end reminder: 2 minutes before the interval ends.
       if (show.getIntervalEndTime() != null) {
           LocalDateTime intervalEnd = LocalDateTime.of(
                   show.getShowDate(), show.getIntervalEndTime());

           if (!simulatedNow.isBefore(
                   intervalEnd.minusMinutes(2))
                   && simulatedNow.isBefore(intervalEnd)) {

               notificationService.createNotification(
                       booking.getMobileNumber(),
                       "SIMULATION - Interval Ending Soon",
                       "Simulated reminder: please return to your seat. "
                               + "The interval ends at "
                               + show.getIntervalEndTime() + ".",
                       "INTERVAL_END_REMINDER");

               results.add("Interval-end reminder condition matched");
           }
       }

       if (results.isEmpty()) {
           results.add(
                   "No reminder condition matched this simulated time");
       }

       return results;
   }


}
