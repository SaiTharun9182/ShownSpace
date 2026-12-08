
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.NavigationNode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NavigationNodeRepository
        extends JpaRepository<NavigationNode, Long> {

    List<NavigationNode> findByTheatreIdAndActiveTrue(Long theatreId);

    Optional<NavigationNode> findByIdAndTheatreIdAndActiveTrue(
            Long id,
            Long theatreId
    );

    List<NavigationNode> findByTheatreIdAndNodeTypeAndActiveTrue(
            Long theatreId,
            String nodeType
    );
}
