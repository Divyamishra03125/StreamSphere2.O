package com.streamsphere.admin.dto;

public record RecoveryStatsDto(
        long total,
        long pending,
        long approved,
        long rejected,
        long completed,
        long expired,
        long cancelled
) {}
