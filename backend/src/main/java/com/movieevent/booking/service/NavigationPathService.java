
package com.movieevent.booking.service;

import com.movieevent.booking.entity.NavigationNode;
import com.movieevent.booking.entity.NavigationPath;
import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.repository.NavigationNodeRepository;
import com.movieevent.booking.repository.NavigationPathRepository;
import com.movieevent.booking.repository.TheatreRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class NavigationPathService {

    private final NavigationPathRepository pathRepository;
    private final NavigationNodeRepository nodeRepository;
    private final TheatreRepository theatreRepository;

    public NavigationPathService(
            NavigationPathRepository pathRepository,
            NavigationNodeRepository nodeRepository,
            TheatreRepository theatreRepository) {
        this.pathRepository = pathRepository;
        this.nodeRepository = nodeRepository;
        this.theatreRepository = theatreRepository;
    }

    @Transactional
    public NavigationPath createPath(
            Long theatreId,
            Long fromNodeId,
            Long toNodeId,
            double distance,
            boolean accessible,
            String description) {

        if (fromNodeId.equals(toNodeId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start and destination locations must be different"
            );
        }

        if (!Double.isFinite(distance) || distance <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Distance must be greater than zero"
            );
        }

        Theatre theatre = theatreRepository.findById(theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Theatre not found"
                ));

        NavigationNode fromNode = nodeRepository
                .findByIdAndTheatreIdAndActiveTrue(fromNodeId, theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active starting location not found in this theatre"
                ));

        NavigationNode toNode = nodeRepository
                .findByIdAndTheatreIdAndActiveTrue(toNodeId, theatreId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active destination location not found in this theatre"
                ));

        NavigationPath path = new NavigationPath();
        path.setTheatre(theatre);
        path.setFromNode(fromNode);
        path.setToNode(toNode);
        path.setDistance(distance);
        path.setAccessible(accessible);
        path.setActive(true);
        path.setDescription(description);

        return pathRepository.save(path);
    }

    @Transactional(readOnly = true)
    public List<NavigationPath> getTheatrePaths(Long theatreId) {

        if (!theatreRepository.existsById(theatreId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Theatre not found"
            );
        }

        return pathRepository.findByTheatreIdAndActiveTrue(theatreId);
    }

    @Transactional(readOnly = true)
    public List<NavigationPath> getAccessiblePaths(Long theatreId) {

        if (!theatreRepository.existsById(theatreId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Theatre not found"
            );
        }

        return pathRepository
                .findByTheatreIdAndAccessibleTrueAndActiveTrue(theatreId);
    }
}
