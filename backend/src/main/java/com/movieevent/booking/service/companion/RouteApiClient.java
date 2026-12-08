
package com.movieevent.booking.service.companion;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.movieevent.booking.dto.companion.CompanionResponse.Point;
import com.movieevent.booking.dto.companion.CompanionResponse.RouteDetails;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Component
public class RouteApiClient {

    private static final String OSRM_URL =
            "https://router.project-osrm.org/route/v1/driving/";

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public RouteApiClient(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public RouteDetails getRoute(
            double originLat,
            double originLon,
            double destinationLat,
            double destinationLon,
            String travelMode) {

        validateCoordinates(originLat, originLon);
        validateCoordinates(destinationLat, destinationLon);

        String mode = normalizeMode(travelMode);

        String url = OSRM_URL
                + originLon + "," + originLat
                + ";" + destinationLon + "," + destinationLat
                + "?overview=full&geometries=geojson&steps=true";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(25))
                .header("Accept", "application/json")
                .GET()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new IllegalStateException(
                        "Routing provider returned HTTP "
                                + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());

            if (!"Ok".equals(root.path("code").asText())) {
                throw new IllegalStateException(
                        "No driving route found for these coordinates.");
            }

            JsonNode route = root.path("routes").path(0);

            double distanceKm =
                    route.path("distance").asDouble() / 1000.0;

            double durationMinutes =
                    route.path("duration").asDouble() / 60.0;

            List<List<Double>> polyline = new ArrayList<>();

            JsonNode coordinates = route
                    .path("geometry")
                    .path("coordinates");

            for (JsonNode coordinate : coordinates) {
                double longitude = coordinate.get(0).asDouble();
                double latitude = coordinate.get(1).asDouble();

                // Frontend expects [latitude, longitude].
                polyline.add(List.of(latitude, longitude));
            }

            List<String> steps = new ArrayList<>();

            JsonNode legs = route.path("legs");

            for (JsonNode leg : legs) {
                for (JsonNode step : leg.path("steps")) {

                    String roadName = step.path("name").asText("");
                    JsonNode maneuver = step.path("maneuver");

                    String type = maneuver.path("type").asText("");
                    String modifier =
                            maneuver.path("modifier").asText("");

                    String instruction = type.replace('_', ' ');

                    if (!modifier.isBlank()) {
                        instruction += " " + modifier;
                    }

                    if (!roadName.isBlank()) {
                        instruction += " onto " + roadName;
                    }

                    if (!instruction.isBlank()) {
                        steps.add(instruction);
                    }
                }
            }

            Point origin = new Point(
                    originLat, originLon, "Starting point");

            Point destination = new Point(
                    destinationLat, destinationLon, "Theatre");

            return buildDetails(mode, distanceKm, durationMinutes, origin,
                    destination, polyline, steps, false);

        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Route request was interrupted.", ex);

        } catch (IOException ex) {
            throw new IllegalStateException(
                    "Unable to retrieve driving directions.", ex);
        }
    }

    /** Straight-line based estimate used when the live routing server cannot be reached. */
    public RouteDetails estimateRoute(
            double originLat,
            double originLon,
            double destinationLat,
            double destinationLon,
            String travelMode) {

        validateCoordinates(originLat, originLon);
        validateCoordinates(destinationLat, destinationLon);
        String mode = normalizeMode(travelMode);

        double dLat = Math.toRadians(destinationLat - originLat);
        double dLon = Math.toRadians(destinationLon - originLon);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(originLat))
                * Math.cos(Math.toRadians(destinationLat))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double straightKm = 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        double distanceKm = Math.max(0.1, straightKm * 1.35);
        double speedKmh = switch (mode) {
            case "walking" -> 4.8;
            case "two-wheeler" -> 28.0;
            case "transit" -> 20.0;
            default -> 24.0;
        };
        double minutes = distanceKm / speedKmh * 60.0;

        List<List<Double>> polyline = new ArrayList<>();
        polyline.add(List.of(originLat, originLon));
        polyline.add(List.of(destinationLat, destinationLon));

        List<String> steps = new ArrayList<>();
        steps.add("Live turn-by-turn directions are unavailable right now.");
        steps.add(String.format("Head towards the theatre, about %.1f km away.", distanceKm));

        Point origin = new Point(originLat, originLon, "Starting point");
        Point destination = new Point(destinationLat, destinationLon, "Theatre");
        return buildDetails(mode, distanceKm, minutes, origin, destination,
                polyline, steps, true);
    }

    private static String normalizeMode(String travelMode) {
        String mode = travelMode == null || travelMode.isBlank()
                ? "driving" : travelMode.trim().toLowerCase();
        if (!List.of("driving", "two-wheeler", "transit", "walking").contains(mode)) {
            throw new IllegalArgumentException("Unsupported travel mode: " + travelMode);
        }
        return mode;
    }

    private static RouteDetails buildDetails(
            String mode,
            double distanceKm,
            double drivingMinutes,
            Point origin,
            Point destination,
            List<List<Double>> polyline,
            List<String> steps,
            boolean approximate) {

        double minutes;
        String label;
        switch (mode) {
            case "walking":
                minutes = distanceKm / 4.8 * 60.0;
                label = "walking";
                break;
            case "two-wheeler":
                minutes = drivingMinutes * 0.85;
                label = "two-wheeler";
                break;
            case "transit":
                minutes = drivingMinutes * 1.4 + 8.0;
                label = "metro/bus";
                break;
            default:
                minutes = drivingMinutes;
                label = "driving";
        }
        int hour = java.time.LocalTime.now().getHour();
        String traffic;
        if (mode.equals("walking")) {
            traffic = "LOW";
        } else if ((hour >= 8 && hour < 11) || (hour >= 17 && hour < 21)) {
            traffic = "HEAVY";
            minutes = minutes * 1.25;
        } else if (hour >= 11 && hour < 17) {
            traffic = "MODERATE";
        } else {
            traffic = "LOW";
        }
        String summary = String.format(
                "Estimated %s distance: %.1f km. Estimated duration: %.0f minutes. "
                        + "Traffic level is estimated from the time of day.%s",
                label, distanceKm, minutes,
                approximate ? " Approximate route: live routing is unavailable." : "");
        return new RouteDetails(distanceKm, minutes, mode, origin, destination,
                polyline, traffic, summary, steps);
    }


    private void validateCoordinates(
            double latitude,
            double longitude) {

        if (!Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {

            throw new IllegalArgumentException(
                    "Invalid latitude or longitude.");
        }
    }
}
