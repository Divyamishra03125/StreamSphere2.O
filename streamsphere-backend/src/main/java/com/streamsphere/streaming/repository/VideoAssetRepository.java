package com.streamsphere.streaming.repository;

import com.streamsphere.streaming.entity.VideoAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VideoAssetRepository extends JpaRepository<VideoAsset, Long> {
    List<VideoAsset> findByContentIdAndEnabledTrue(Long contentId);
    List<VideoAsset> findByEpisodeIdAndEnabledTrue(Long episodeId);
    Optional<VideoAsset> findFirstByContentIdAndAssetTypeAndEnabledTrue(Long contentId, VideoAsset.AssetType assetType);
    Optional<VideoAsset> findFirstByEpisodeIdAndEnabledTrue(Long episodeId);
    Optional<VideoAsset> findByIdAndEnabledTrue(Long id);
}
