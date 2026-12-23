package com.meditrack.exception;

/**
 * Custom exceptions thrown by the service layer. {@link GlobalExceptionHandler} converts each of
 * them into a clean JSON error response with the right HTTP status code.
 */
public final class ApiExceptions {

    private ApiExceptions() {
    }

    /** HTTP 404 - the requested record does not exist. */
    public static class ResourceNotFoundException extends RuntimeException {
        public ResourceNotFoundException(String message) {
            super(message);
        }
    }

    /** HTTP 400 - the request is well-formed but breaks a business rule. */
    public static class BadRequestException extends RuntimeException {
        public BadRequestException(String message) {
            super(message);
        }
    }

    /** HTTP 409 - the request conflicts with existing data (duplicate e-mail, double booking...). */
    public static class ConflictException extends RuntimeException {
        public ConflictException(String message) {
            super(message);
        }
    }
}
