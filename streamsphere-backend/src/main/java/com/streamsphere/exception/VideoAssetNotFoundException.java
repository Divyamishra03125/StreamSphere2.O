package com.streamsphere.exception;

public class VideoAssetNotFoundException extends RuntimeException {
    public VideoAssetNotFoundException(String message) {
        super(message);
    }
}
