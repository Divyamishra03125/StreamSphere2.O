package com.streamsphere.history.entity;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "watch_history",
        uniqueConstraints = @UniqueConstraint(name = "uq_watch_history_user_content_asset",
                columnNames = {"user_id", "content_id", "video_asset_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WatchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "episode_id")
    private Episode episode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "video_asset_id")
    private VideoAsset videoAsset;

    @Column(name = "progress_seconds", nullable = false)
    private int progressSeconds;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "last_watched_at", nullable = false)
    @Builder.Default
    private Instant lastWatchedAt = Instant.now();
}
