
package com.movieevent.booking.controller;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

import com.movieevent.booking.entity.Notification;
import com.movieevent.booking.service.MovieReminderService;
import com.movieevent.booking.service.NotificationService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final MovieReminderService movieReminderService;

    public NotificationController(
            NotificationService notificationService,
            MovieReminderService movieReminderService) {
        this.notificationService = notificationService;
        this.movieReminderService = movieReminderService;
    }

    @GetMapping
    public ResponseEntity<List<Notification>> getMyNotifications(
            Authentication authentication) {

        return ResponseEntity.ok(
                notificationService.getNotifications(
                        authentication.getName()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Object>> getUnreadCount(
            Authentication authentication) {

        return ResponseEntity.ok(
                notificationService.getUnreadCount(
                        authentication.getName()));
    }

    // Temporary endpoint for testing only
    @PostMapping("/test")
    public ResponseEntity<Notification> createTestNotification(
            Authentication authentication) {

        Notification notification =
                notificationService.createTestNotification(
                        authentication.getName());

        return ResponseEntity.ok(notification);
    }

@PostMapping("/test-reminder/{bookingId}")
public ResponseEntity<List<String>> testReminder(
        @PathVariable Long bookingId,
        Authentication authentication) {

    return ResponseEntity.ok(
            movieReminderService.testRemindersForBooking(
                    bookingId,
                    authentication.getName()));
}


    /**
     * Lets the Events and Sports modules drop their notifications into the one
     * main list. The notification always belongs to the logged-in user, and the
     * type is prefixed (EVENTS_ / SPORTS_) so the UI can tag and filter it.
     */
    @PostMapping("/push")
    public ResponseEntity<Notification> push(
            @RequestBody Map<String, String> body,
            Authentication authentication) {

        String module = String.valueOf(body.getOrDefault("module", "")).toUpperCase();
        if (!module.equals("EVENTS") && !module.equals("SPORTS")) {
            return ResponseEntity.badRequest().build();
        }
        String title = body.getOrDefault("title", "").trim();
        String message = body.getOrDefault("message", "").trim();
        if (title.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        if (title.length() > 200) title = title.substring(0, 200);
        if (message.length() > 1000) message = message.substring(0, 1000);
        String kind = body.getOrDefault("kind", "INFO").toUpperCase().replaceAll("[^A-Z0-9_]", "");
        if (kind.isEmpty()) kind = "INFO";

        return ResponseEntity.ok(
                notificationService.createNotification(
                        authentication.getName(),
                        title,
                        message,
                        module + "_" + kind));
    }

    @PutMapping("/{notificationId}/read")
    public ResponseEntity<Notification> markAsRead(
            @PathVariable Long notificationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                notificationService.markAsRead(
                        notificationId,
                        authentication.getName()));
    }

@PostMapping("/test-reminder-timing/{bookingId}")
public ResponseEntity<?> testReminderTiming(
        @PathVariable Long bookingId,
        Authentication authentication) {

    try {
        List<String> results =
                movieReminderService.testReminderTiming(
                        bookingId,
                        authentication.getName());

        return ResponseEntity.ok(results);

    } catch (IllegalArgumentException e) {
        return ResponseEntity.status(404)
                .body(e.getMessage());

    } catch (SecurityException e) {
        return ResponseEntity.status(403)
                .body(e.getMessage());

    } catch (IllegalStateException e) {
        return ResponseEntity.badRequest()
                .body(e.getMessage());
    }
}

@PostMapping("/test-scheduler")
public ResponseEntity<Map<String, Object>> testScheduler(
        Authentication authentication) {

    movieReminderService.sendMovieReminders();

    Map<String, Object> response = new java.util.LinkedHashMap<>();
    response.put("message", "Reminder scheduler executed");
    response.put("note",
            "This runs the scheduler for all eligible confirmed bookings.");

    return ResponseEntity.ok(response);
}

@PostMapping("/test-scheduler/{bookingId}")
public ResponseEntity<List<String>> simulateScheduler(
        @PathVariable Long bookingId,
        @RequestParam LocalDateTime simulatedTime,
        Authentication authentication) {

    List<String> results =
            movieReminderService.simulateRemindersForBooking(
                    bookingId,
                    authentication.getName(),
                    simulatedTime);

    return ResponseEntity.ok(results);
}



}
