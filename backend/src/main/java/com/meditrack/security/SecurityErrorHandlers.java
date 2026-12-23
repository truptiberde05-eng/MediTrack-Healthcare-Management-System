package com.meditrack.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.meditrack.exception.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.LocalDateTime;

/**
 * Spring Security rejects some requests before they reach a controller (no token, or the wrong
 * role for a URL rule). These two handlers make those rejections return the same JSON error shape
 * as the rest of the API.
 */
public final class SecurityErrorHandlers {

    private SecurityErrorHandlers() {
    }

    private static void write(ObjectMapper mapper, HttpServletRequest request, HttpServletResponse response,
                              HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiError body = new ApiError(LocalDateTime.now(), status.value(), status.getReasonPhrase(), message,
                request.getRequestURI(), null);
        mapper.writeValue(response.getOutputStream(), body);
    }

    /** HTTP 401: the caller is not logged in (or the token is missing/invalid/expired). */
    @Component
    public static class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

        private final ObjectMapper mapper;

        public RestAuthenticationEntryPoint(ObjectMapper mapper) {
            this.mapper = mapper;
        }

        @Override
        public void commence(HttpServletRequest request, HttpServletResponse response,
                             AuthenticationException authException) throws IOException {
            write(mapper, request, response, HttpStatus.UNAUTHORIZED, "Authentication required. Please log in.");
        }
    }

    /** HTTP 403: the caller is logged in but their role is not allowed to do this. */
    @Component
    public static class RestAccessDeniedHandler implements AccessDeniedHandler {

        private final ObjectMapper mapper;

        public RestAccessDeniedHandler(ObjectMapper mapper) {
            this.mapper = mapper;
        }

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response,
                           AccessDeniedException accessDeniedException) throws IOException {
            write(mapper, request, response, HttpStatus.FORBIDDEN, "You do not have permission to perform this action");
        }
    }
}
