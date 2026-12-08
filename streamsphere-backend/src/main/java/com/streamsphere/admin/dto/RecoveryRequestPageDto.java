package com.streamsphere.admin.dto;

import java.util.List;

public record RecoveryRequestPageDto(
        List<RecoveryRequestAdminDto> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {}
