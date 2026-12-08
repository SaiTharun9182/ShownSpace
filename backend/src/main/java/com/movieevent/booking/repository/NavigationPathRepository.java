
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.NavigationPath;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NavigationPathRepository
        extends JpaRepository<NavigationPath, Long> {

    List<NavigationPath> findByTheatreIdAndActiveTrue(Long theatreId);

    List<NavigationPath> findByTheatreIdAndFromNodeIdAndActiveTrue(
            Long theatreId,
            Long fromNodeId
    );

    List<NavigationPath> findByTheatreIdAndAccessibleTrueAndActiveTrue(
            Long theatreId
    );
}
