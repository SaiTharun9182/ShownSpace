
package com.movieevent.booking.service;

import com.movieevent.booking.dto.IntervalScheduleRequest;
import com.movieevent.booking.entity.IntervalSchedule;
import com.movieevent.booking.repository.IntervalScheduleRepository;
import com.movieevent.booking.repository.ShowRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class IntervalScheduleService {

    private final IntervalScheduleRepository intervalRepository;
    private final ShowRepository showRepository;

    public IntervalScheduleService(
            IntervalScheduleRepository intervalRepository,
            ShowRepository showRepository) {
        this.intervalRepository = intervalRepository;
        this.showRepository = showRepository;
    }

    @Transactional
    public IntervalSchedule configure(IntervalScheduleRequest request) {

        if (!showRepository.existsById(request.getShowId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Movie show not found"
            );
        }

        IntervalSchedule schedule = intervalRepository
                .findByShowId(request.getShowId())
                .orElseGet(IntervalSchedule::new);

        schedule.setShowId(request.getShowId());
        schedule.setIntervalStartMinute(
                request.getIntervalStartMinute()
        );
        schedule.setIntervalDurationMinutes(
                request.getIntervalDurationMinutes()
        );
        schedule.setEnabled(true);

        // Reset reminder tracking when settings change.
        schedule.setLastIntervalReminderAt(null);
        schedule.setLastRestartReminderAt(null);

        return intervalRepository.save(schedule);
    }

    public List<IntervalSchedule> getAll() {
        return intervalRepository.findAll();
    }

    public IntervalSchedule getByShowId(Long showId) {
        return intervalRepository.findByShowId(showId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Interval configuration not found"
                ));
    }

    @Transactional
    public IntervalSchedule setEnabled(
            Long showId, boolean enabled) {

        IntervalSchedule schedule = getByShowId(showId);
        schedule.setEnabled(enabled);

        return intervalRepository.save(schedule);
    }
}
