package com.streamsphere.streaming.service;

import com.streamsphere.config.StorageProperties;
import com.streamsphere.exception.PlaybackNotAuthorizedException;
import com.streamsphere.exception.VideoAssetNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.nio.file.Files;
import java.nio.file.Path;

@Service
@RequiredArgsConstructor
public class StorageService {

    private final StorageProperties storageProperties;

    public Path resolveSafeVideoPath(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            throw new VideoAssetNotFoundException("Video storage key is empty.");
        }
        String sanitized = storageKey.replace('\\', '/').trim();
        if (sanitized.contains("..") || sanitized.startsWith("/") || sanitized.contains(":")) {
            throw new PlaybackNotAuthorizedException("Invalid video storage path.");
        }

        Path baseDir = Path.of(storageProperties.getVideoDirectory()).toAbsolutePath().normalize();
        Path target = baseDir.resolve(sanitized).normalize();
        if (!target.startsWith(baseDir)) {
            throw new PlaybackNotAuthorizedException("Video path traversal rejected.");
        }
        if (!Files.exists(target) || !Files.isRegularFile(target) || !Files.isReadable(target)) {
            throw new VideoAssetNotFoundException("Video file not found on storage: " + sanitized);
        }
        return target;
    }
}
