package com.streamsphere.streaming.entity;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.series.entity.Episode;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "video_assets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VideoAsset {

    public enum AssetType { FULL_MOVIE, FULL_EPISODE, TRAILER, DEMO_VIDEO }
    public enum StorageType { LOCAL_FILE, OBJECT_STORAGE, AUTHORIZED_EXTERNAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "episode_id")
    private Episode episode;

    @Enumerated(EnumType.STRING)
    @Column(name = "asset_type", nullable = false, length = 30)
    private AssetType assetType;

    @Enumerated(EnumType.STRING)
    @Column(name = "storage_type", nullable = false, length = 30)
    private StorageType storageType;

    @Column(name = "storage_key", nullable = false, length = 600)
    private String storageKey;

    @Column(name = "mime_type", nullable = false, length = 120)
    @Builder.Default
    private String mimeType = "video/mp4";

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "authorization_status", nullable = false, length = 40)
    @Builder.Default
    private String authorizationStatus = "AUTHORIZED";

    @Column(name = "license_reference", length = 400)
    private String licenseReference;

    @Column(name = "requires_auth", nullable = false)
    @Builder.Default
    private boolean requiresAuth = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
