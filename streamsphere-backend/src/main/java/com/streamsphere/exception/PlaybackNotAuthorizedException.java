package com.streamsphere.exception;

public class PlaybackNotAuthorizedException extends RuntimeException {
    public PlaybackNotAuthorizedException(String message) {
        super(message);
    }
}
