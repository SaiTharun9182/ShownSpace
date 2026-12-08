package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_event_performances", indexes = {
    @Index(name = "idx_nl_perf_event", columnList = "event_id"),
    @Index(name = "idx_nl_perf_artist", columnList = "artist_id")
})
public class EventPerformance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "artist_id", nullable = false, length = 64)
    private String artistId;

    @Column(name = "stage_name", length = 120)
    private String stageName;

    @Column(name = "set_title", length = 160)
    private String setTitle;

    @Column(name = "set_start_time", nullable = false)
    private LocalDateTime setStartTime;

    @Column(name = "set_end_time", nullable = false)
    private LocalDateTime setEndTime;

    @Column(nullable = false)
    private boolean headliner = false;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 1;

    public EventPerformance() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getArtistId() { return artistId; }
    public void setArtistId(String artistId) { this.artistId = artistId; }
    public String getStageName() { return stageName; }
    public void setStageName(String stageName) { this.stageName = stageName; }
    public String getSetTitle() { return setTitle; }
    public void setSetTitle(String setTitle) { this.setTitle = setTitle; }
    public LocalDateTime getSetStartTime() { return setStartTime; }
    public void setSetStartTime(LocalDateTime setStartTime) { this.setStartTime = setStartTime; }
    public LocalDateTime getSetEndTime() { return setEndTime; }
    public void setSetEndTime(LocalDateTime setEndTime) { this.setEndTime = setEndTime; }
    public boolean isHeadliner() { return headliner; }
    public void setHeadliner(boolean headliner) { this.headliner = headliner; }
    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }
}

