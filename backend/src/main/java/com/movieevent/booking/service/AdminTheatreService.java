
package com.movieevent.booking.service;

import com.movieevent.booking.dto.TheatreRequest;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.TheatreRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AdminTheatreService {

    private final TheatreRepository theatreRepository;

    public AdminTheatreService(TheatreRepository theatreRepository) {
        this.theatreRepository = theatreRepository;
    }

    public List<Theatre> getAllTheatres() {
        return theatreRepository.findAll();
    }

    public Theatre getTheatreById(Long id) {
        return theatreRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Theatre not found"));
    }

    public Theatre createTheatre(TheatreRequest request) {
        validate(request);

        Theatre theatre = new Theatre();
        copyDetails(request, theatre);
        theatre.setActive(true);

        return theatreRepository.save(theatre);
    }

    public Theatre updateTheatre(Long id, TheatreRequest request) {
        validate(request);

        Theatre theatre = getTheatreById(id);

        if (!theatre.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Cannot update an inactive theatre");
        }

        copyDetails(request, theatre);

        return theatreRepository.save(theatre);
    }

    public Theatre deactivateTheatre(Long id) {
        Theatre theatre = getTheatreById(id);

        if (!theatre.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Theatre is already inactive");
        }

        theatre.setActive(false);
        return theatreRepository.save(theatre);
    }

    private void copyDetails(
            TheatreRequest request, Theatre theatre) {

        theatre.setName(request.name().trim());
        theatre.setCity(request.city().trim());
        theatre.setArea(clean(request.area()));
        theatre.setAddress(clean(request.address()));
        theatre.setPostalCode(clean(request.postalCode()));
        theatre.setContactNumber(clean(request.contactNumber()));
    }

    private String clean(String value) {
        return value == null || value.isBlank()
                ? null : value.trim();
    }

    private void validate(TheatreRequest request) {
        if (request == null
                || request.name() == null
                || request.name().isBlank()
                || request.city() == null
                || request.city().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Theatre name and city are required");
        }

        if (request.name().trim().length() > 150
                || request.city().trim().length() > 100
                || length(request.area()) > 150
                || length(request.address()) > 300
                || length(request.postalCode()) > 20
                || length(request.contactNumber()) > 20) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "One or more theatre fields exceed the allowed length");
        }
    }

    private int length(String value) {
        return value == null ? 0 : value.trim().length();
    }
}
