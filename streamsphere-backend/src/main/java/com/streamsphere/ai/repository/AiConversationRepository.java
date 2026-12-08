package com.streamsphere.ai.repository;

import com.streamsphere.ai.entity.AiConversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiConversationRepository extends JpaRepository<AiConversation, Long> {

    Optional<AiConversation> findBySessionToken(String sessionToken);

    List<AiConversation> findTop30ByUserIdOrderByUpdatedAtDesc(Long userId);
}
