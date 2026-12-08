package com.streamsphere.verdict.repository;

import com.streamsphere.verdict.entity.Verdict;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VerdictRepository extends JpaRepository<Verdict, Long> {
    Optional<Verdict> findTopByContentIdOrderByGeneratedAtDesc(Long contentId);
}
