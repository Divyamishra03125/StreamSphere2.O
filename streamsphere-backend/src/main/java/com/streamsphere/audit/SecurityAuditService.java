package com.streamsphere.audit;

import com.streamsphere.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SecurityAuditService {

    private final SecurityAuditLogRepository repository;

    @Transactional
    public void log(User subjectUser, User actor, Long recoveryRequestId, String action, String outcome, String safeMetadata) {
        repository.save(SecurityAuditLog.builder()
                .user(subjectUser)
                .actor(actor)
                .recoveryRequestId(recoveryRequestId)
                .action(action)
                .outcome(outcome)
                .safeMetadata(safeMetadata)
                .build());
    }

    @Transactional(readOnly = true)
    public List<SecurityAuditLogDto> listRecent() {
        return repository.findRecentWithUsers().stream()
                .limit(100)
                .map(SecurityAuditLogDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SecurityAuditLogDto> listForRecoveryRequest(Long requestId) {
        return repository.findByRecoveryRequestId(requestId).stream()
                .map(SecurityAuditLogDto::from)
                .toList();
    }
}
