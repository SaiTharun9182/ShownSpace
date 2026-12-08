
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.TheatreRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class TheatreService {

    private final TheatreRepository theatreRepository;

    public TheatreService(TheatreRepository theatreRepository) {
        this.theatreRepository = theatreRepository;
    }

    public Theatre addTheatre(Theatre theatre) {
        theatre.setActive(true);
        return theatreRepository.save(theatre);
    }

    public List<Theatre> getAllTheatres() {
        return theatreRepository.findByActiveTrue();
    }

    public List<Theatre> getTheatresByCity(String city) {
        if (city == null || city.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "City is required");
        }
        return theatreRepository.findByCityIgnoreCaseAndActiveTrue(
                city.trim());
    }

    public Theatre getTheatreById(Long id) {
        Theatre theatre = theatreRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Theatre not found"));

        if (!theatre.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Theatre not found");
        }

        return theatre;
    }

    public Theatre updateTheatre(Long id, Theatre updatedTheatre) {
        Theatre theatre = getTheatreById(id);

        theatre.setName(updatedTheatre.getName());
        theatre.setCity(updatedTheatre.getCity());
        theatre.setArea(updatedTheatre.getArea());
        theatre.setAddress(updatedTheatre.getAddress());
        theatre.setPostalCode(updatedTheatre.getPostalCode());
        theatre.setContactNumber(updatedTheatre.getContactNumber());

        return theatreRepository.save(theatre);
    }

    public void deleteTheatre(Long id) {
        Theatre theatre = getTheatreById(id);
        theatre.setActive(false);
        theatreRepository.save(theatre);
    }
}
