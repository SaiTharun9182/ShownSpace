
package com.movieevent.booking.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ExpiredSeatHoldScheduler {

    private final ShowSeatService showSeatService;

    public ExpiredSeatHoldScheduler(ShowSeatService showSeatService) {
        this.showSeatService = showSeatService;
    }

    @Scheduled(fixedDelay = 30000)
    public void releaseExpiredSeatHolds() {
        showSeatService.releaseExpiredHolds();
    }
}
