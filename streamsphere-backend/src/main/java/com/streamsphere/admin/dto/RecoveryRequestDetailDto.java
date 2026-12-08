package com.streamsphere.admin.dto;

import com.streamsphere.audit.SecurityAuditLogDto;

import java.time.Instant;
import java.util.List;

public record RecoveryRequestDetailDto(
        RecoveryRequestAdminDto request,
        Instant accountCreatedAt,
        boolean accountEnabled,
        boolean securityQuestionsConfigured,
        int securityQuestionsVersion,
        Instant securityQuestionsUpdatedAt,
        List<RecoveryRequestAdminDto> previousRequests,
        List<AdminAuditLogDto> auditHistory,
        List<SecurityAuditLogDto> securityAuditLogs
) {}
