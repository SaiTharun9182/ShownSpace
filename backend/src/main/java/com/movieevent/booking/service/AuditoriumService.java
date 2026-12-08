
package com.movieevent.booking.service;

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
public class AuditoriumService {

    private final AuditoriumRepository auditoriumRepository;
    private final TheatreRepository theatreRepository;

    public AuditoriumService(
            AuditoriumRepository auditoriumRepository,
            TheatreRepository theatreRepository) {
        this.auditoriumRepository = auditoriumRepository;
        this.theatreRepository = theatreRepository;
    }

    @Transactional
    public Auditorium addAuditorium(
            Long theatreId, Auditorium auditorium) {

        Theatre theatre = theatreRepository.findById(theatreId)
                .filter(Theatre::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Active theatre not found"));

        if (auditorium.getName() == null
                || auditorium.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Auditorium name is required");
        }

        if (auditorium.getTotalSeats() == null
                || auditorium.getTotalSeats() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Total seats must be greater than zero");
        }

        String name = auditorium.getName().trim();

        if (auditoriumRepository
                .existsByTheatre_IdAndNameIgnoreCase(theatreId, name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An auditorium with this name already exists");
        }

        auditorium.setId(null);
        auditorium.setName(name);
        auditorium.setTheatre(theatre);
        auditorium.setActive(true);

        return auditoriumRepository.save(auditorium);
    }

    @Transactional(readOnly = true)
    public List<Auditorium> getAuditoriumsByTheatre(Long theatreId) {

        if (!theatreRepository.existsById(theatreId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Theatre not found");
        }

        return auditoriumRepository
                .findByTheatre_IdAndActiveTrue(theatreId);
    }

    @Transactional(readOnly = true)
    public Auditorium getAuditoriumById(Long id) {
        return auditoriumRepository.findById(id)
                .filter(Auditorium::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Auditorium not found"));
    }
}
