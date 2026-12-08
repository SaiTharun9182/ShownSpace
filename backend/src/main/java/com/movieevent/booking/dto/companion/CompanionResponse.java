
package com.movieevent.booking.dto.companion;

import java.time.LocalDateTime;
import java.util.List;

public class CompanionResponse {

    private CompanionResponse() {
    }

    public record Point(
            double latitude,
            double longitude,
            String label
    ) {
    }

    public record TheatreData(
            Long id,
            String name,
            String city,
            String address,
            Double latitude,
            Double longitude,
            String amenities,
            boolean cancellationAvailable
    ) {
    }

    public record RouteDetails(
            double distanceKm,
            double durationMinutes,
            String travelMode,
            Point origin,
            Point destination,
            List<List<Double>> polyline,
            String trafficIndicator,
            String summary,
            List<String> steps
    ) {
    }

    public record CurrentWeather(
            double tempC,
            double tempF,
            double feelsLikeC,
            String condition,
            String icon,
            int humidity,
            int precipitationProb,
            double windKph,
            int uvIndex
    ) {
    }

    public record ShowtimeWeather(
            String targetTime,
            double tempC,
            String condition,
            int rainProbability,
            String smartAlertBanner
    ) {
    }

    public record HourlyForecast(
            String time,
            double tempC,
            String condition,
            String icon,
            int rainProbability
    ) {
    }

    public record WeatherDetails(
            Long theatreId,
            String theatreName,
            double latitude,
            double longitude,
            double radiusKm,
            String source,
            CurrentWeather current,
            ShowtimeWeather showtimeForecast,
            List<HourlyForecast> hourlyForecast
    ) {
    }

    public record CompanionHubData(
            TheatreData theatre,
            RouteDetails route,
            WeatherDetails weather,
            LocalDateTime fetchedAt,
            boolean cached
    ) {
    }
}
