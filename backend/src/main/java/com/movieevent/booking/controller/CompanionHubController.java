
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.companion.CompanionResponse.CompanionHubData;
import com.movieevent.booking.dto.companion.CompanionResponse.RouteDetails;
import com.movieevent.booking.dto.companion.CompanionResponse.WeatherDetails;
import com.movieevent.booking.service.companion.CompanionAggregatorService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/companion")
public class CompanionHubController {

    private final CompanionAggregatorService companionService;

    public CompanionHubController(
            CompanionAggregatorService companionService) {
        this.companionService = companionService;
    }

    @GetMapping("/hub")
    public CompanionHubData getHub(
            @RequestParam Long theatreId,
            @RequestParam(required = false) Double originLat,
            @RequestParam(required = false) Double originLon,
            @RequestParam(defaultValue = "driving") String travelMode,
            @RequestParam(defaultValue = "19:30") String showTime) {

        try {
            return companionService.getHub(
                    theatreId,
                    originLat,
                    originLon,
                    travelMode,
                    showTime
            );
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), ex);
        }
    }

    @GetMapping("/theatres/{id}/weather")
    public WeatherDetails getWeather(
            @PathVariable Long id,
            @RequestParam(defaultValue = "19:30") String showTime) {

        try {
            return companionService.getWeather(id, showTime);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), ex);
        }
    }

    @GetMapping("/theatres/{id}/route")
    public RouteDetails getRoute(
            @PathVariable Long id,
            @RequestParam Double originLat,
            @RequestParam Double originLon,
            @RequestParam(defaultValue = "driving") String travelMode) {

        try {
            return companionService.getRoute(
                    id,
                    originLat,
                    originLon,
                    travelMode
            );
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), ex);
        }
    }
}
