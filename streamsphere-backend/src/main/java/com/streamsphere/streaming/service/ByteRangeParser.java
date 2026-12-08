package com.streamsphere.streaming.service;

import com.streamsphere.exception.RangeNotSatisfiableException;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class ByteRangeParser {

    public Optional<ByteRange> parse(String rangeHeader, long fileSize) {
        if (rangeHeader == null || rangeHeader.isBlank()) {
            return Optional.empty();
        }
        if (fileSize <= 0) {
            throw new RangeNotSatisfiableException("Empty media file cannot satisfy byte range.", 0);
        }

        String normalized = rangeHeader.trim();
        if (!normalized.regionMatches(true, 0, "bytes=", 0, 6)) {
            throw new RangeNotSatisfiableException("Unsupported range unit.", fileSize);
        }

        String spec = normalized.substring(6).trim();
        int commaIdx = spec.indexOf(',');
        if (commaIdx >= 0) {
            spec = spec.substring(0, commaIdx).trim();
        }
        int dashIdx = spec.indexOf('-');
        if (dashIdx < 0) {
            throw new RangeNotSatisfiableException("Invalid Range header syntax.", fileSize);
        }

        String startPart = spec.substring(0, dashIdx).trim();
        String endPart = spec.substring(dashIdx + 1).trim();

        long start;
        long end;
        try {
            if (startPart.isEmpty()) {
                // Suffix range: bytes=-N
                if (endPart.isEmpty()) {
                    throw new RangeNotSatisfiableException("Empty suffix byte range.", fileSize);
                }
                long suffixLength = Long.parseLong(endPart);
                if (suffixLength <= 0) {
                    throw new RangeNotSatisfiableException("Suffix byte length must be positive.", fileSize);
                }
                start = Math.max(0L, fileSize - suffixLength);
                end = fileSize - 1L;
            } else {
                start = Long.parseLong(startPart);
                if (start < 0 || start >= fileSize) {
                    throw new RangeNotSatisfiableException("Requested start offset exceeds file length.", fileSize);
                }
                if (endPart.isEmpty()) {
                    end = fileSize - 1L;
                } else {
                    end = Math.min(Long.parseLong(endPart), fileSize - 1L);
                }
            }
        } catch (NumberFormatException ex) {
            throw new RangeNotSatisfiableException("Malformed byte range numbers.", fileSize);
        }

        if (start > end) {
            throw new RangeNotSatisfiableException("Requested range start exceeds end.", fileSize);
        }

        return Optional.of(new ByteRange(start, end, (end - start) + 1L, fileSize));
    }
}
