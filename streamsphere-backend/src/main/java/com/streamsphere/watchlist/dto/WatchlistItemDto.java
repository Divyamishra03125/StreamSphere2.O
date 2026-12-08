package com.streamsphere.watchlist.dto;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.common.ContentType;
import com.streamsphere.watchlist.entity.WatchlistItem;

import java.time.Instant;
import java.util.List;

public record WatchlistItemDto(
        Long id,
        Long contentId,
        String externalId,
        ContentType contentType,
        String title,
        String originalLanguage,
        Integer releaseYear,
        String posterPath,
        String backdropPath,
        Double rating,
        List<String> genres,
        Instant addedAt
) {
    public static WatchlistItemDto from(WatchlistItem item) {
        Content c = item.getContent();
        return new WatchlistItemDto(
                item.getId(),
                c.getId(),
                c.getExternalId(),
                c.getContentType(),
                c.getTitle(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                c.getPosterPath(),
                c.getBackdropPath(),
                c.getRating(),
                c.getGenres().stream().map(Genre::getName).sorted().toList(),
                item.getAddedAt()
        );
    }
}
