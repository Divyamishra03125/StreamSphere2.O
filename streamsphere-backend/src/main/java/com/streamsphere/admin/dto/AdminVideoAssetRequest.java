package com.streamsphere.admin.dto;

import com.streamsphere.streaming.entity.VideoAsset;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminVideoAssetRequest {
    @NotNull(message = "contentId is required")
    private Long contentId;
    private Long episodeId;
    @NotNull(message = "assetType is required")
    private VideoAsset.AssetType assetType;
    @NotNull(message = "storageType is required")
    private VideoAsset.StorageType storageType;
    @NotBlank(message = "storageKey is required")
    private String storageKey;
    private String mimeType;
    private Long fileSize;
    private Integer durationSeconds;
    private String authorizationStatus;
    private String licenseReference;
    private Boolean requiresAuth;
    private Boolean enabled;
}
