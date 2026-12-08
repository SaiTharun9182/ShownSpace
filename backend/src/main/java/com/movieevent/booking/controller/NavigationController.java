
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.NavigationNode;
import com.movieevent.booking.service.NavigationService;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/navigation")
public class NavigationController {

    private final NavigationService navigationService;

    public NavigationController(NavigationService navigationService) {
        this.navigationService = navigationService;
    }

    // Get all active navigation locations in a theatre
    @GetMapping("/theatres/{theatreId}/locations")
    public List<Map<String, Object>> getTheatreLocations(
            @PathVariable Long theatreId) {

        return navigationService.getTheatreLocations(theatreId)
                .stream()
                .map(this::toLocationResponse)
                .toList();
    }

    // Get one navigation location
    @GetMapping("/theatres/{theatreId}/locations/{nodeId}")
    public Map<String, Object> getLocation(
            @PathVariable Long theatreId,
            @PathVariable Long nodeId) {

        return toLocationResponse(
                navigationService.getLocation(theatreId, nodeId)
        );
    }

    // Get the navigation location linked to an auditorium
    @GetMapping("/theatres/{theatreId}/auditoriums/{auditoriumId}")
    public Map<String, Object> getAuditoriumLocation(
            @PathVariable Long theatreId,
            @PathVariable Long auditoriumId) {

        return toLocationResponse(
                navigationService.getAuditoriumLocation(
                        theatreId,
                        auditoriumId
                )
        );
    }

    // Create a navigation location
    @PostMapping("/theatres/{theatreId}/locations")
    public Map<String, Object> createLocation(
            @PathVariable Long theatreId,
            @RequestBody Map<String, Object> request) {

        String name = getRequiredString(request, "name");
        String nodeType = getRequiredString(request, "nodeType");

        Double xCoordinate = getRequiredDouble(request, "xCoordinate");
        Double yCoordinate = getRequiredDouble(request, "yCoordinate");

        String description = request.get("description") == null
                ? null
                : request.get("description").toString();

        Long auditoriumId = null;

        if (request.get("auditoriumId") != null) {
            auditoriumId = Long.valueOf(
                    request.get("auditoriumId").toString()
            );
        }

        NavigationNode node = navigationService.createLocation(
                theatreId,
                auditoriumId,
                name,
                nodeType,
                xCoordinate,
                yCoordinate,
                description
        );

        return toLocationResponse(node);
    }

    private String getRequiredString(
            Map<String, Object> request,
            String fieldName) {

        Object value = request.get(fieldName);

        if (value == null || value.toString().isBlank()) {
            throw new IllegalArgumentException(
                    fieldName + " is required"
            );
        }

        return value.toString().trim();
    }

    private Double getRequiredDouble(
            Map<String, Object> request,
            String fieldName) {

        Object value = request.get(fieldName);

        if (value == null) {
            throw new IllegalArgumentException(
                    fieldName + " is required"
            );
        }

        try {
            Double number = Double.valueOf(value.toString());

            if (!Double.isFinite(number)) {
                throw new IllegalArgumentException(
                        fieldName + " must be a finite number"
                );
            }

            return number;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException(
                    fieldName + " must be a valid number"
            );
        }
    }

    private Map<String, Object> toLocationResponse(
            NavigationNode node) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", node.getId());
        response.put("theatreId", node.getTheatre().getId());
        response.put("name", node.getName());
        response.put("nodeType", node.getNodeType());
        response.put("xCoordinate", node.getXCoordinate());
        response.put("yCoordinate", node.getYCoordinate());
        response.put("description", node.getDescription());
        response.put("active", node.isActive());

        if (node.getAuditorium() != null) {
            response.put(
                    "auditoriumId",
                    node.getAuditorium().getId()
            );
            response.put(
                    "auditoriumName",
                    node.getAuditorium().getName()
            );
        } else {
            response.put("auditoriumId", null);
            response.put("auditoriumName", null);
        }

        return response;
    }
}
