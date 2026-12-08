
package com.movieevent.booking.repository;

import com.movieevent.booking.entity.Theatre;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TheatreRepository extends JpaRepository<Theatre, Long> {

    List<Theatre> findByActiveTrue();

    List<Theatre> findByCityIgnoreCaseAndActiveTrue(String city);
    long countByActiveTrue();
}
