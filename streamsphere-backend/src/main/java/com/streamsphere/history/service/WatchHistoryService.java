package com.streamsphere.history.service;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.history.dto.HistoryProgressRequest;
import com.streamsphere.history.dto.WatchHistoryDto;
import com.streamsphere.history.entity.WatchHistory;
import com.streamsphere.history.repository.WatchHistoryRepository;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.series.repository.EpisodeRepository;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class WatchHistoryService {

    private final WatchHistoryRepository watchHistoryRepository;
    private final ContentRepository contentRepository;
    private final EpisodeRepository episodeRepository;
    private final VideoAssetRepository videoAssetRepository;
    private final UserService userService;

    @Transactional(readOnly = true)
    public PagedResponse<WatchHistoryDto> getHistory(String email, int page, int size) {
        User user = userService.getByEmail(email);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(size, 1), 100));
        Page<WatchHistory> result = watchHistoryRepository.findByUserIdOrderByLastWatchedAtDesc(user.getId(), pageable);
        return PagedResponse.from(result.map(WatchHistoryDto::from));
    }

    @Transactional
    public WatchHistoryDto recordProgress(String email, Long pathContentId, HistoryProgressRequest request) {
        Long contentId = pathContentId != null ? pathContentId : request.contentId();
        if (contentId == null) {
            throw new InvalidRequestException("contentId is required.");
        }

        User user = userService.getByEmail(email);
        Content content = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        Episode episode = request.episodeId() != null
                ? episodeRepository.findById(request.episodeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Episode not found: " + request.episodeId()))
                : null;

        VideoAsset asset = request.videoAssetId() != null
                ? videoAssetRepository.findByIdAndEnabledTrue(request.videoAssetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Video asset not found: " + request.videoAssetId()))
                : null;

        int progress = Math.max(0, request.progressSeconds());
        int duration = Math.max(0, request.durationSeconds());
        if (duration > 0 && progress > duration) {
            progress = duration;
        }
        boolean completed = Boolean.TRUE.equals(request.completed())
                || (duration > 0 && progress >= Math.floor(duration * 0.95));

        Optional<WatchHistory> existing = asset != null
                ? watchHistoryRepository.findByUserIdAndContentIdAndVideoAssetId(user.getId(), contentId, asset.getId())
                : watchHistoryRepository.findFirstByUserIdAndContentIdAndVideoAssetIdIsNullOrderByLastWatchedAtDesc(user.getId(), contentId);

        WatchHistory entity = existing.orElseGet(() -> WatchHistory.builder()
                .user(user)
                .content(content)
                .videoAsset(asset)
                .build());

        entity.setEpisode(episode);
        entity.setProgressSeconds(progress);
        entity.setDurationSeconds(duration);
        entity.setCompleted(completed);
        entity.setLastWatchedAt(Instant.now());

        return WatchHistoryDto.from(watchHistoryRepository.save(entity));
    }

    @Transactional
    public void deleteHistoryEntry(String email, Long id) {
        User user = userService.getByEmail(email);
        WatchHistory item = watchHistoryRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Watch history entry not found: " + id));
        watchHistoryRepository.delete(item);
    }
}
