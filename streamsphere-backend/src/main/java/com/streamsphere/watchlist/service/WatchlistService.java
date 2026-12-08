package com.streamsphere.watchlist.service;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.recommendation.entity.ContentInteraction.InteractionType;
import com.streamsphere.recommendation.service.RecommendationService;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.service.UserService;
import com.streamsphere.watchlist.dto.WatchlistItemDto;
import com.streamsphere.watchlist.entity.WatchlistItem;
import com.streamsphere.watchlist.repository.WatchlistRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WatchlistService {

    private final WatchlistRepository watchlistRepository;
    private final ContentRepository contentRepository;
    private final UserService userService;
    private final RecommendationService recommendationService;

    public WatchlistService(
            WatchlistRepository watchlistRepository,
            ContentRepository contentRepository,
            UserService userService
    ) {
        this(watchlistRepository, contentRepository, userService, null);
    }

    @Autowired
    public WatchlistService(
            WatchlistRepository watchlistRepository,
            ContentRepository contentRepository,
            UserService userService,
            RecommendationService recommendationService
    ) {
        this.watchlistRepository = watchlistRepository;
        this.contentRepository = contentRepository;
        this.userService = userService;
        this.recommendationService = recommendationService;
    }

    @Transactional(readOnly = true)
    public PagedResponse<WatchlistItemDto> getWatchlist(String email, ContentType type, int page, int size) {
        User user = userService.getByEmail(email);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "addedAt"));
        Page<WatchlistItem> result = type == null
                ? watchlistRepository.findAllByUserId(user.getId(), pageable)
                : watchlistRepository.findAllByUserIdAndContentType(user.getId(), type, pageable);
        return PagedResponse.from(result.map(WatchlistItemDto::from));
    }

    @Transactional
    public WatchlistItemDto addToWatchlist(String email, Long contentId) {
        if (contentId == null) {
            throw new InvalidRequestException("contentId is required.");
        }
        User user = userService.getByEmail(email);
        Content content = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        WatchlistItem item = watchlistRepository.findByUserIdAndContentId(user.getId(), contentId)
                .orElseGet(() -> watchlistRepository.save(WatchlistItem.builder()
                        .user(user)
                        .content(content)
                        .build()));
        if (recommendationService != null) {
            recommendationService.recordInteraction(email, contentId, InteractionType.WATCHLIST_ADD);
        }
        return WatchlistItemDto.from(item);
    }

    @Transactional
    public void removeFromWatchlist(String email, Long contentId) {
        User user = userService.getByEmail(email);
        watchlistRepository.deleteByUserIdAndContentId(user.getId(), contentId);
        if (recommendationService != null) {
            recommendationService.recordInteraction(email, contentId, InteractionType.WATCHLIST_REMOVE);
        }
    }

    @Transactional(readOnly = true)
    public boolean isInWatchlist(String email, Long contentId) {
        User user = userService.getByEmail(email);
        return watchlistRepository.existsByUserIdAndContentId(user.getId(), contentId);
    }
}
