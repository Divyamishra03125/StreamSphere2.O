package com.streamsphere.connect.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StreamingProviderDto {
    private Long id;
    private Integer externalProviderId;
    private String name;
    private String logoPath;
}
