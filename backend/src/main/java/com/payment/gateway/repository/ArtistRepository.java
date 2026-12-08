package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.Artist;

public interface ArtistRepository extends JpaRepository<Artist, String> {
    List<Artist> findByNormalizedNameContaining(String normalizedName);
}

