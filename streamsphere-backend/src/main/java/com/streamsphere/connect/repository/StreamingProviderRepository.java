package com.streamsphere.connect.repository;

import com.streamsphere.connect.entity.StreamingProvider;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StreamingProviderRepository extends JpaRepository<StreamingProvider, Long> {
    Optional<StreamingProvider> findByNameIgnoreCase(String name);
    Optional<StreamingProvider> findByExternalProviderId(Integer externalProviderId);
}
