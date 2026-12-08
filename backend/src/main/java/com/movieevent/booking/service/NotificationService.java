
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Notification;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.movieevent.booking.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(
            NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public Notification createNotification(
            String mobileNumber,
            String title,
            String message,
            String type) {

        Notification notification = new Notification();
        notification.setMobileNumber(mobileNumber);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);

        return notificationRepository.save(notification);
    }

    public List<Notification> getNotifications(String mobileNumber) {
        return notificationRepository
                .findByMobileNumberOrderByCreatedAtDesc(mobileNumber);
    }

    public Map<String, Object> getUnreadCount(String mobileNumber) {
        long count = notificationRepository
                .countByMobileNumberAndIsReadFalse(mobileNumber);

        Map<String, Object> response = new HashMap<>();
        response.put("unreadCount", count);

        return response;
    }
    

public Notification createTestNotification(String mobileNumber) {
    return createNotification(
            mobileNumber,
            "Test Notification",
            "Your notification module is working successfully.",
            "SYSTEM"
    );
}

public Notification markAsRead(Long notificationId, String mobileNumber) {
    Notification notification = notificationRepository
            .findById(notificationId)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Notification not found"
            ));

    if (!notification.getMobileNumber().equals(mobileNumber)) {
        throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Notification not found"
        );
    }

    notification.setRead(true);

    return notificationRepository.save(notification);
}

}
