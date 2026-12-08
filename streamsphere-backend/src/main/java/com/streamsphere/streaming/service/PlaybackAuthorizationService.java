package com.streamsphere.streaming.service;

import com.streamsphere.exception.PlaybackNotAuthorizedException;
import com.streamsphere.security.JwtService;
import com.streamsphere.streaming.entity.VideoAsset;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PlaybackAuthorizationService {

    private final JwtService jwtService;

    public void verifyAuthorized(VideoAsset asset, Authentication authentication, String playbackToken) {
        if (!asset.isEnabled() || !"AUTHORIZED".equalsIgnoreCase(asset.getAuthorizationStatus())) {
            throw new PlaybackNotAuthorizedException("This video asset is not authorized for playback.");
        }
        if (asset.getStorageType() == VideoAsset.StorageType.AUTHORIZED_EXTERNAL) {
            throw new PlaybackNotAuthorizedException("External assets must be watched via their official provider link.");
        }
        if (!asset.isRequiresAuth()) {
            return;
        }
        boolean hasAuthUser = authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equalsIgnoreCase(String.valueOf(authentication.getPrincipal()));
        boolean hasValidPlaybackToken = playbackToken != null
                && !playbackToken.isBlank()
                && jwtService.validatePlaybackToken(playbackToken, asset.getId());

        if (!hasAuthUser && !hasValidPlaybackToken) {
            throw new PlaybackNotAuthorizedException("Authentication or valid playback token is required to stream this asset.");
        }
    }
}
