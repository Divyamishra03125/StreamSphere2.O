package com.streamsphere.streaming.service;

import com.streamsphere.exception.VideoAssetNotFoundException;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class VideoStreamingService {

    private static final int CHUNK_SIZE = 64 * 1024;

    private final VideoAssetRepository videoAssetRepository;
    private final PlaybackAuthorizationService authorizationService;
    private final StorageService storageService;
    private final ByteRangeParser byteRangeParser;

    @Transactional(readOnly = true)
    public ResponseEntity<StreamingResponseBody> streamAsset(
            Long assetId,
            String rangeHeader,
            String playbackToken,
            Authentication authentication,
            boolean headOnly
    ) {
        VideoAsset asset = videoAssetRepository.findByIdAndEnabledTrue(assetId)
                .orElseThrow(() -> new VideoAssetNotFoundException("Video asset not found: " + assetId));

        authorizationService.verifyAuthorized(asset, authentication, playbackToken);

        Path videoPath = storageService.resolveSafeVideoPath(asset.getStorageKey());
        long fileSize;
        try {
            fileSize = Files.size(videoPath);
        } catch (IOException ex) {
            throw new VideoAssetNotFoundException("Unable to read video asset size: " + assetId);
        }

        String mimeType = (asset.getMimeType() != null && !asset.getMimeType().isBlank())
                ? asset.getMimeType()
                : "video/mp4";
        MediaType mediaType = MediaType.parseMediaType(mimeType);

        Optional<ByteRange> parsedRange = byteRangeParser.parse(rangeHeader, fileSize);
        if (parsedRange.isEmpty()) {
            StreamingResponseBody body = headOnly ? null : outputStream -> copyRange(videoPath, 0L, fileSize, outputStream);
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(fileSize)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                    .body(body);
        }

        ByteRange range = parsedRange.get();
        StreamingResponseBody body = headOnly ? null
                : outputStream -> copyRange(videoPath, range.start(), range.contentLength(), outputStream);

        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                .contentType(mediaType)
                .contentLength(range.contentLength())
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_RANGE, range.toContentRangeHeader())
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                .body(body);
    }

    private void copyRange(Path file, long startOffset, long bytesToCopy, java.io.OutputStream out) throws IOException {
        byte[] buffer = new byte[CHUNK_SIZE];
        long remaining = bytesToCopy;
        try (RandomAccessFile raf = new RandomAccessFile(file.toFile(), "r")) {
            raf.seek(startOffset);
            while (remaining > 0) {
                int toRead = (int) Math.min(buffer.length, remaining);
                int bytesRead = raf.read(buffer, 0, toRead);
                if (bytesRead == -1) {
                    break;
                }
                out.write(buffer, 0, bytesRead);
                remaining -= bytesRead;
            }
            out.flush();
        } catch (IOException ex) {
            // Seek/cancel interrupts from browser <video> elements close sockets early and are normal
            String msg = ex.getMessage() != null ? ex.getMessage().toLowerCase() : "";
            if (msg.contains("broken pipe") || msg.contains("connection reset") || msg.contains("aborted")) {
                log.debug("Client interrupted video stream for {}: {}", file.getFileName(), ex.getMessage());
                return;
            }
            throw ex;
        }
    }
}
