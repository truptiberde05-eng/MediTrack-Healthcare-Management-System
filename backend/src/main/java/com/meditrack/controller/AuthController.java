package com.meditrack.controller;

import com.meditrack.dto.AuthDtos.ChangePasswordRequest;
import com.meditrack.dto.AuthDtos.LoginRequest;
import com.meditrack.dto.AuthDtos.LoginResponse;
import com.meditrack.dto.AuthDtos.UserDto;
import com.meditrack.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** Public. Returns a JWT and the user's profile. */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /**
     * JWTs are stateless, so the server has nothing to "end". Logging out means the browser deletes
     * its copy of the token. This endpoint exists so the frontend has one clear place to call.
     */
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout() {
        return ResponseEntity.ok(Map.of("message", "Logged out. Please discard your token."));
    }

    @GetMapping("/me")
    public UserDto me() {
        return authService.me();
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }
}
