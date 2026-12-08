package com.streamsphere.watchlist.dto;

public record WatchlistAddRequest(
        Long contentId,
        Long movieId
) {
    public Long resolvedContentId() {
        return contentId != null ? contentId : movieId;
    }
}
