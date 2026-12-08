
package com.movieevent.booking.service;

import com.movieevent.booking.entity.Auditorium;
import com.movieevent.booking.entity.NavigationNode;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.AuditoriumRepository;
import com.movieevent.booking.repository.NavigationNodeRepository;
import com.movieevent.booking.repository.TheatreRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class NavigationService {

    private final NavigationNodeRepository navigationNodeRepository;
    private final AuditoriumRepository auditoriumRepository;
    private final TheatreRepository theatreRepository;

    public NavigationService(
            NavigationNodeRepository navigationNodeRepository,
            AuditoriumRepository auditoriumRepository,
            TheatreRepository theatreRepository) {

        this.navigationNodeRepository = navigationNodeRepository;
        this.auditoriumRepository = auditoriumRepository;
        this.theatreRepository = theatreRepository;
    }

    // Get all active navigation locations in a theatre
    @Transactional(readOnly = true)
    public List<NavigationNode> getTheatreLocations(Long theatreId) {

        theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Theatre not found"
                ));

        return navigationNodeRepository
                .findByTheatreIdAndActiveTrue(theatreId);
    }

    // Get one active navigation location
    @Transactional(readOnly = true)
    public NavigationNode getLocation(Long theatreId, Long nodeId) {

        return navigationNodeRepository
                .findByIdAndTheatreIdAndActiveTrue(nodeId, theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Navigation location not found in this theatre"
                ));
    }

    // Get the navigation location linked to an auditorium
    @Transactional(readOnly = true)
    public NavigationNode getAuditoriumLocation(
            Long theatreId,
            Long auditoriumId) {

        Theatre theatre = theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Theatre not found"
                ));

        Auditorium auditorium = auditoriumRepository
                .findById(auditoriumId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Auditorium not found"
                ));

        if (auditorium.getTheatre() == null
                || !auditorium.getTheatre().getId()
                        .equals(theatre.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This auditorium does not belong to the selected theatre"
            );
        }

        return navigationNodeRepository
                .findByTheatreIdAndActiveTrue(theatreId)
                .stream()
                .filter(node -> node.getAuditorium() != null)
                .filter(node -> node.getAuditorium().getId()
                        .equals(auditoriumId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No navigation location is configured for this auditorium"
                ));
    }

    // Create a navigation location
    @Transactional
    public NavigationNode createLocation(
            Long theatreId,
            Long auditoriumId,
            String name,
            String nodeType,
            Double xCoordinate,
            Double yCoordinate,
            String description) {

        Theatre theatre = theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Theatre not found"
                ));

        Auditorium auditorium = null;

        // Auditorium is optional for shared locations
        if (auditoriumId != null) {

            auditorium = auditoriumRepository.findById(auditoriumId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Auditorium not found"
                    ));

            if (auditorium.getTheatre() == null
                    || !auditorium.getTheatre().getId()
                            .equals(theatreId)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "This auditorium does not belong to the selected theatre"
                );
            }
        }

        NavigationNode node = new NavigationNode();

        node.setTheatre(theatre);
        node.setAuditorium(auditorium);
        node.setName(name);
        node.setNodeType(nodeType.trim().toUpperCase());
        node.setXCoordinate(xCoordinate);
        node.setYCoordinate(yCoordinate);
        node.setDescription(description);
        node.setActive(true);

        return navigationNodeRepository.save(node);
    }
}
