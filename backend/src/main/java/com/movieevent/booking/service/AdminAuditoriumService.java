
package com.movieevent.booking.service;

import com.movieevent.booking.dto.AuditoriumRequest;
import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.TheatreRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class AdminAuditoriumService {

    private final AuditoriumRepository auditoriumRepository;
    private final TheatreRepository theatreRepository;

    public AdminAuditoriumService(
            AuditoriumRepository auditoriumRepository,
            TheatreRepository theatreRepository) {
        this.auditoriumRepository = auditoriumRepository;
        this.theatreRepository = theatreRepository;
    }

    public List<Auditorium> getAllAuditoriums() {
        return auditoriumRepository.findAll();
    }

    public Auditorium getAuditoriumById(Long id) {
        return auditoriumRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Auditorium not found"));
    }

    public Auditorium createAuditorium(AuditoriumRequest request) {
        validate(request);

        Theatre theatre = getActiveTheatre(request.theatreId());
        checkDuplicateName(theatre.getId(), request.name(), null);

        Auditorium auditorium = new Auditorium();
        auditorium.setTheatre(theatre);
        auditorium.setName(request.name().trim());
        auditorium.setTotalSeats(request.totalSeats());
        auditorium.setActive(true);

        return auditoriumRepository.save(auditorium);
    }

    public Auditorium updateAuditorium(
            Long id, AuditoriumRequest request) {
        validate(request);

        Auditorium auditorium = getAuditoriumById(id);

        if (!auditorium.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot update an inactive auditorium");
        }

        Theatre theatre = getActiveTheatre(request.theatreId());
        checkDuplicateName(theatre.getId(), request.name(), id);

        auditorium.setTheatre(theatre);
        auditorium.setName(request.name().trim());
        auditorium.setTotalSeats(request.totalSeats());

        return auditoriumRepository.save(auditorium);
    }

    public Auditorium deactivateAuditorium(Long id) {
        Auditorium auditorium = getAuditoriumById(id);

        if (!auditorium.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Auditorium is already inactive");
        }

        auditorium.setActive(false);
        return auditoriumRepository.save(auditorium);
    }

    private Theatre getActiveTheatre(Long theatreId) {
        if (theatreId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Theatre ID is required");
        }

        Theatre theatre = theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Theatre not found"));

        if (!theatre.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot assign an auditorium to an inactive theatre");
        }

        return theatre;
    }

    private void checkDuplicateName(
            Long theatreId, String name, Long currentId) {

        boolean duplicate = auditoriumRepository
                .existsByTheatre_IdAndNameIgnoreCase(theatreId, name.trim());

        if (duplicate) {
            boolean sameRecord = currentId != null
                    && auditoriumRepository.findByTheatre_IdAndActiveTrue(theatreId)
                    .stream()
                    .anyMatch(a -> a.getId().equals(currentId)
                            && a.getName().equalsIgnoreCase(name.trim()));

            if (!sameRecord) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "An auditorium with this name already exists in the theatre");
            }
        }
    }

    private void validate(AuditoriumRequest request) {
        if (request == null
                || request.theatreId() == null
                || request.name() == null
                || request.name().isBlank()
                || request.totalSeats() == null
                || request.totalSeats() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Theatre ID, auditorium name and positive totalSeats are required");
        }

        if (request.name().trim().length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Auditorium name must not exceed 100 characters");
        }
    }
}
