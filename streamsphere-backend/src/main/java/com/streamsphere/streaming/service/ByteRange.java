package com.streamsphere.streaming.service;

public record ByteRange(
        long start,
        long end,
        long contentLength,
        long totalLength
) {
    public String toContentRangeHeader() {
        return "bytes " + start + "-" + end + "/" + totalLength;
    }
}
