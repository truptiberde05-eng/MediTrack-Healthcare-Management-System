package com.meditrack.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** The JSON shape of every error returned by the API. */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> fieldErrors) {
}
