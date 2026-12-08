package com.streamsphere.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminActorRequest {
    private String externalSource;
    private String externalId;
    @NotBlank(message = "Actor name is required")
    private String name;
    private String originalName;
    private String profilePath;
    private String biography;
    private String knownForDepartment;
    private Double popularity;
}
