
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Booking;
import com.movieevent.booking.repository.BookingRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
public class PreShowReminderService {

    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;

    private static final Logger logger =
            LoggerFactory.getLogger(PreShowReminderService.class);

    public PreShowReminderService(
            BookingRepository bookingRepository,
            NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    //@Scheduled(fixedRate = 60000)
    @Transactional
    public void sendPreShowReminders() {

        logger.info("Pre-show reminder scheduler is running");

        LocalDateTime now = LocalDateTime.now();

        List<Booking> bookings =
                bookingRepository
                        .findByStatusIgnoreCaseAndReminderSentFalse(
                                "CONFIRMED");

        for (Booking booking : bookings) {

            LocalDate showDate =
                    booking.getMovieShow().getShowDate();

            LocalTime showTime =
                    booking.getMovieShow().getStartTime();

            if (showDate == null || showTime == null) {
                continue;
            }

            LocalDateTime showStart =
                    LocalDateTime.of(showDate, showTime);

            // Send reminder 15–20 minutes before the show.
            if (showStart.isAfter(now.plusMinutes(14))
                    && !showStart.isAfter(now.plusMinutes(20))) {

                String message = "Reminder: Your booking "
                        + booking.getBookingReference()
                        + " is confirmed. Your show starts at "
                        + showTime
                        + " on " + showDate
                        + ". Please arrive 15–20 minutes early.";

                notificationService.createNotification(
                        booking.getMobileNumber(),
                        "Upcoming Show Reminder",
                        message,
                        "REMINDER"
                );

                logger.info(
                        "Pre-show reminder sent for booking: {}",
                        booking.getBookingReference());

                booking.setReminderSent(true);
                bookingRepository.save(booking);
            }
        }
    }
}
