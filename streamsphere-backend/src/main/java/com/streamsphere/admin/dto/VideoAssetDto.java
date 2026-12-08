package com.streamsphere.admin.dto;

import com.streamsphere.streaming.entity.VideoAsset;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoAssetDto {
    private Long id;
    private Long contentId;
    private Long episodeId;
    private VideoAsset.AssetType assetType;
    private VideoAsset.StorageType storageType;
    private String storageKey;
    private String mimeType;
    private Long fileSize;
    private Integer durationSeconds;
    private String authorizationStatus;
    private String licenseReference;
    private boolean requiresAuth;
    private boolean enabled;
    private Instant createdAt;
}
