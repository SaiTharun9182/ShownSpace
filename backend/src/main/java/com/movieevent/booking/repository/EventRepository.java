package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {

    List<Event> findByActiveTrueOrderByStartDateTimeAsc();

    List<Event> findByCategoryIgnoreCaseAndActiveTrueOrderByStartDateTimeAsc(
            String category
    );

    List<Event> findByTitleContainingIgnoreCaseAndActiveTrue(
            String title
    );
}