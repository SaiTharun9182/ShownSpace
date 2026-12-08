package com.payment.gateway.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.payment.gateway.entity.ArtistAlias;

public interface ArtistAliasRepository extends JpaRepository<ArtistAlias, Long> {
    List<ArtistAlias> findByArtistId(String artistId);
    List<ArtistAlias> findByNormalizedAliasContaining(String normalizedAlias);
}

