package com.streamsphere.history.dto;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.common.ContentType;
import com.streamsphere.history.entity.WatchHistory;

import java.time.Instant;

public record WatchHistoryDto(
        Long id,
        Long contentId,
        ContentType contentType,
        String title,
        String posterPath,
        String backdropPath,
        Long episodeId,
        Long videoAssetId,
        int progressSeconds,
        int durationSeconds,
        boolean completed,
        int progressPercent,
        Instant lastWatchedAt
) {
    public static WatchHistoryDto from(WatchHistory h) {
        Content c = h.getContent();
        int pct = h.getDurationSeconds() > 0
                ? (int) Math.min(100, Math.round((h.getProgressSeconds() * 100.0) / h.getDurationSeconds()))
                : (h.isCompleted() ? 100 : 0);
        return new WatchHistoryDto(
                h.getId(),
                c.getId(),
                c.getContentType(),
                c.getTitle(),
                c.getPosterPath(),
                c.getBackdropPath(),
                h.getEpisode() != null ? h.getEpisode().getId() : null,
                h.getVideoAsset() != null ? h.getVideoAsset().getId() : null,
                h.getProgressSeconds(),
                h.getDurationSeconds(),
                h.isCompleted(),
                pct,
                h.getLastWatchedAt()
        );
    }
}
