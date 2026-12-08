package com.streamsphere.catalogue.repository;

import com.streamsphere.catalogue.entity.CatalogueSyncLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CatalogueSyncLogRepository extends JpaRepository<CatalogueSyncLog, Long> {
    List<CatalogueSyncLog> findTop20ByOrderByStartedAtDesc();
}
