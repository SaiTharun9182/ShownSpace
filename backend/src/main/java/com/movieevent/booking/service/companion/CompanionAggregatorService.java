
package com.movieevent.booking.service.companion;

import com.fasterxml.jackson.databind.JsonNode;
import com.movieevent.booking.dto.companion.CompanionResponse;
import com.movieevent.booking.dto.companion.CompanionResponse.*;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.TheatreRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class CompanionAggregatorService {

    private final TheatreRepository theatreRepository;
    private final WeatherApiClient weatherApiClient;
    private final RouteApiClient routeApiClient;

    public CompanionAggregatorService(
            TheatreRepository theatreRepository,
            WeatherApiClient weatherApiClient,
            RouteApiClient routeApiClient) {
        this.theatreRepository = theatreRepository;
        this.weatherApiClient = weatherApiClient;
        this.routeApiClient = routeApiClient;
    }

    public CompanionHubData getHub(
            Long theatreId,
            Double originLat,
            Double originLon,
            String travelMode,
            String showTime) {

        Theatre theatre = getTheatre(theatreId);

        if (originLat == null || originLon == null) {
            throw new IllegalArgumentException(
                    "Origin latitude and longitude are required.");
        }

        if (theatre.getLatitude() == null
                || theatre.getLongitude() == null) {
            throw new IllegalStateException(
                    "Theatre coordinates are missing. "
                    + "Add latitude and longitude for theatre "
                    + theatre.getId() + ".");
        }

        RouteDetails route;
        try {
            route = getRoute(theatre, originLat, originLon, travelMode);
        } catch (IllegalArgumentException ex) {
            throw ex; // bad input: report it
        } catch (RuntimeException ex) {
            // live routing server unreachable: fall back to an estimate
            route = routeApiClient.estimateRoute(
                    originLat, originLon,
                    theatre.getLatitude(), theatre.getLongitude(),
                    travelMode);
        }

        WeatherDetails weather;
        try {
            weather = getWeather(theatre, showTime);
        } catch (RuntimeException ex) {
            weather = null; // the app shows "weather unavailable" and keeps the route
        }

        return new CompanionHubData(
                mapTheatre(theatre),
                route,
                weather,
                LocalDateTime.now(),
                false
        );
    }

    public WeatherDetails getWeather(
            Long theatreId,
            String showTime) {

        return getWeather(getTheatre(theatreId), showTime);
    }

    public RouteDetails getRoute(
            Long theatreId,
            Double originLat,
            Double originLon,
            String travelMode) {

        Theatre theatre = getTheatre(theatreId);

        if (originLat == null || originLon == null) {
            throw new IllegalArgumentException(
                    "Origin latitude and longitude are required.");
        }

        return getRoute(
                theatre, originLat, originLon, travelMode);
    }

    private Theatre getTheatre(Long theatreId) {
        if (theatreId == null) {
            throw new IllegalArgumentException(
                    "Theatre ID is required.");
        }

        return theatreRepository.findById(theatreId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Theatre not found: " + theatreId));
    }

    private TheatreData mapTheatre(Theatre theatre) {
        return new TheatreData(
                theatre.getId(),
                theatre.getName(),
                theatre.getCity(),
                theatre.getAddress(),
                theatre.getLatitude(),
                theatre.getLongitude(),
                "",
                theatre.isCancellationAllowed()
        );
    }

    private RouteDetails getRoute(
            Theatre theatre,
            double originLat,
            double originLon,
            String travelMode) {

        if (theatre.getLatitude() == null
                || theatre.getLongitude() == null) {
            throw new IllegalStateException(
                    "Theatre coordinates are missing. "
                    + "Add latitude and longitude for theatre "
                    + theatre.getId() + ".");
        }

        return routeApiClient.getRoute(
                originLat,
                originLon,
                theatre.getLatitude(),
                theatre.getLongitude(),
                travelMode
        );
    }

    private WeatherDetails getWeather(
            Theatre theatre,
            String showTime) {

        if (theatre.getLatitude() == null
                || theatre.getLongitude() == null) {
            throw new IllegalStateException(
                    "Theatre coordinates are missing. "
                    + "Add latitude and longitude for theatre "
                    + theatre.getId() + ".");
        }

        JsonNode root = weatherApiClient.getForecast(
                theatre.getLatitude(),
                theatre.getLongitude());

        JsonNode current = root.path("current");
        JsonNode hourly = root.path("hourly");

        double temperature = current
                .path("temperature_2m").asDouble();

        double feelsLike = current
                .path("apparent_temperature").asDouble();

        int humidity = current
                .path("relative_humidity_2m").asInt();

        double wind = current
                .path("wind_speed_10m").asDouble();

        int currentCode = current
                .path("weather_code").asInt(-1);

        int currentPrecipitation = (int) Math.round(
                current.path("precipitation").asDouble());

        CurrentWeather currentWeather = new CurrentWeather(
                temperature,
                temperature * 9.0 / 5.0 + 32.0,
                feelsLike,
                WeatherApiClient.describeWeather(currentCode),
                WeatherApiClient.weatherIcon(currentCode),
                humidity,
                currentPrecipitation,
                wind,
                0
        );

        List<HourlyForecast> hourlyForecast = new ArrayList<>();

        JsonNode times = hourly.path("time");
        JsonNode temperatures = hourly.path("temperature_2m");
        JsonNode rainProbabilities =
                hourly.path("precipitation_probability");
        JsonNode codes = hourly.path("weather_code");

        for (int i = 0; i < times.size(); i++) {
            String time = times.get(i).asText();

            if (hourlyForecast.size() >= 24) {
                break;
            }

            int code = codes.get(i).asInt(-1);

            hourlyForecast.add(new HourlyForecast(
                    time,
                    temperatures.get(i).asDouble(),
                    WeatherApiClient.describeWeather(code),
                    WeatherApiClient.weatherIcon(code),
                    rainProbabilities.get(i).asInt()
            ));
        }

        String targetTime = showTime == null || showTime.isBlank()
                ? "19:30"
                : showTime;

        LocalTime requestedTime;

        try {
            requestedTime = LocalTime.parse(
                    targetTime,
                    DateTimeFormatter.ofPattern("HH:mm"));
        } catch (java.time.format.DateTimeParseException ex) {
            throw new IllegalArgumentException(
                    "Show time must use HH:mm format, e.g. 19:30.");
        }

        String requestedHour = requestedTime
                .format(DateTimeFormatter.ofPattern("HH:00"));

        String targetDatePrefix = java.time.LocalDate.now()
                .format(DateTimeFormatter.ISO_LOCAL_DATE);

        int targetIndex = -1;

        for (int i = 0; i < times.size(); i++) {
            String time = times.get(i).asText();

            if (time.startsWith(targetDatePrefix)
                    && time.endsWith("T" + requestedHour)) {
                targetIndex = i;
                break;
            }
        }

        if (targetIndex < 0) {
            targetIndex = 0;
        }

        double showTemperature =
                temperatures.get(targetIndex).asDouble();

        int showRainProbability =
                rainProbabilities.get(targetIndex).asInt();

        int showCode = codes.get(targetIndex).asInt(-1);

        String alert = showRainProbability >= 60
                ? "Rain is likely around showtime. "
                    + "Consider carrying an umbrella."
                : "Check the forecast before travelling.";

        ShowtimeWeather showtimeWeather = new ShowtimeWeather(
                times.get(targetIndex).asText(),
                showTemperature,
                WeatherApiClient.describeWeather(showCode),
                showRainProbability,
                alert
        );

        return new WeatherDetails(
                theatre.getId(),
                theatre.getName(),
                theatre.getLatitude(),
                theatre.getLongitude(),
                10.0,
                "Open-Meteo",
                currentWeather,
                showtimeWeather,
                hourlyForecast
        );
    }
}
