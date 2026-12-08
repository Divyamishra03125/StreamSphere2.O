package com.streamsphere.admin.dto;

import com.streamsphere.common.ContentType;

public record CatalogueImportRequest(
        ContentType contentType,
        String language,
        Integer targetCount
) {}
