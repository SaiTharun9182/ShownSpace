
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.NavigationPath;
import com.movieevent.booking.service.NavigationPathService;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/navigation/theatres/{theatreId}/paths")
public class NavigationPathController {

    private final NavigationPathService navigationPathService;

    public NavigationPathController(
            NavigationPathService navigationPathService) {
        this.navigationPathService = navigationPathService;
    }

    // Admin creates a path between two navigation locations
    @PostMapping
    public Map<String, Object> createPath(
            @PathVariable Long theatreId,
            @RequestBody Map<String, Object> request) {

        Long fromNodeId = getRequiredLong(request, "fromNodeId");
        Long toNodeId = getRequiredLong(request, "toNodeId");
        double distance = getRequiredDouble(request, "distance");

        boolean accessible = request.get("accessible") == null
                || Boolean.parseBoolean(
                        request.get("accessible").toString()
                );

        String description = request.get("description") == null
                ? null
                : request.get("description").toString();

        NavigationPath path = navigationPathService.createPath(
                theatreId,
                fromNodeId,
                toNodeId,
                distance,
                accessible,
                description
        );

        return toResponse(path);
    }

    // Get all active paths
    @GetMapping
    public List<Map<String, Object>> getPaths(
            @PathVariable Long theatreId) {

        return navigationPathService.getTheatrePaths(theatreId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get active paths marked accessible
    @GetMapping("/accessible")
    public List<Map<String, Object>> getAccessiblePaths(
            @PathVariable Long theatreId) {

        return navigationPathService.getAccessiblePaths(theatreId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private Long getRequiredLong(
            Map<String, Object> request,
            String field) {

        Object value = request.get(field);

        if (value == null) {
            throw new IllegalArgumentException(
                    field + " is required"
            );
        }

        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException(
                    field + " must be a valid integer"
            );
        }
    }

    private double getRequiredDouble(
            Map<String, Object> request,
            String field) {

        Object value = request.get(field);

        if (value == null) {
            throw new IllegalArgumentException(
                    field + " is required"
            );
        }

        try {
            double number = Double.parseDouble(value.toString());

            if (!Double.isFinite(number) || number <= 0) {
                throw new IllegalArgumentException(
                        field + " must be greater than zero"
                );
            }

            return number;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException(
                    field + " must be a valid number"
            );
        }
    }

    private Map<String, Object> toResponse(NavigationPath path) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", path.getId());
        response.put("theatreId", path.getTheatre().getId());
        response.put("fromNodeId", path.getFromNode().getId());
        response.put("fromNodeName", path.getFromNode().getName());
        response.put("toNodeId", path.getToNode().getId());
        response.put("toNodeName", path.getToNode().getName());
        response.put("distance", path.getDistance());
        response.put("accessible", path.isAccessible());
        response.put("active", path.isActive());
        response.put("description", path.getDescription());

        return response;
    }
}
