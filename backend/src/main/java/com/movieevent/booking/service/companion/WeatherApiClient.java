
package com.movieevent.booking.service.companion;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;


import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

@Component
public class WeatherApiClient {

    private static final String API_URL =
            "https://api.open-meteo.com/v1/forecast";

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public WeatherApiClient(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public JsonNode getForecast(
            double latitude,
            double longitude) {

        if (latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {
            throw new IllegalArgumentException(
                    "Invalid theatre coordinates");
        }

        String url = API_URL
                + "?latitude=" + latitude
                + "&longitude=" + longitude
                + "&current=temperature_2m,relative_humidity_2m,"
                + "apparent_temperature,is_day,precipitation,"
                + "weather_code,wind_speed_10m"
                + "&hourly=temperature_2m,precipitation_probability,"
                + "weather_code,uv_index"
                + "&forecast_days=2"
                + "&timezone=auto";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(20))
                .header("Accept", "application/json")
                .GET()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new IllegalStateException(
                        "Weather provider returned HTTP "
                                + response.statusCode());
            }

            return objectMapper.readTree(response.body());

        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(
                    "Weather request was interrupted", ex);

        } catch (java.io.IOException ex) {
            throw new IllegalStateException(
                    "Unable to retrieve weather forecast", ex);
        }
    }

    public static String describeWeather(int code) {
        return switch (code) {
            case 0 -> "Clear sky";
            case 1 -> "Mainly clear";
            case 2 -> "Partly cloudy";
            case 3 -> "Overcast";
            case 45, 48 -> "Fog";
            case 51, 53, 55 -> "Drizzle";
            case 56, 57 -> "Freezing drizzle";
            case 61, 63, 65 -> "Rain";
            case 66, 67 -> "Freezing rain";
            case 71, 73, 75, 77 -> "Snow";
            case 80, 81, 82 -> "Rain showers";
            case 85, 86 -> "Snow showers";
            case 95, 96, 99 -> "Thunderstorm";
            default -> "Weather unavailable";
        };
    }

    public static String weatherIcon(int code) {
        if (code == 0) {
            return "sun";
        }
        if (code == 1 || code == 2) {
            return "partly-cloudy";
        }
        if (code == 3) {
            return "cloud";
        }
        if (code == 45 || code == 48) {
            return "fog";
        }
        if (code >= 51 && code <= 67
                || code >= 80 && code <= 82) {
            return "rain";
        }
        if (code >= 71 && code <= 86) {
            return "snow";
        }
        if (code >= 95) {
            return "thunderstorm";
        }
        return "cloud";
    }
}
