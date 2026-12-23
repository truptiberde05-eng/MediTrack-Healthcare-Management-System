package com.meditrack.dto;

import com.meditrack.validation.StrongPassword;
import com.meditrack.validation.ValidationPatterns;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Request/response objects for login, profile and user management. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") String email,
            @NotBlank(message = "Password is required") String password) {
    }

    public record UserDto(Long id, String fullName, String email, String role, boolean enabled,
                          LocalDateTime createdAt) {
    }

    public record LoginResponse(String token, String tokenType, long expiresInSeconds, UserDto user) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required") @StrongPassword String newPassword) {
    }

    /** Admin creates a login account. */
    public record UserCreateRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") @Size(max = 150) String email,
            @NotBlank(message = "Password is required") @StrongPassword String password,
            @NotBlank(message = "Role is required")
            @Pattern(regexp = ValidationPatterns.ROLE, message = "Role must be ADMIN, DOCTOR or RECEPTIONIST") String role) {
    }

    /** Admin edits an account (name, role, enabled flag). The e-mail and password are not changed here. */
    public record UserUpdateRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Role is required")
            @Pattern(regexp = ValidationPatterns.ROLE, message = "Role must be ADMIN, DOCTOR or RECEPTIONIST") String role,
            Boolean enabled) {
    }
}
