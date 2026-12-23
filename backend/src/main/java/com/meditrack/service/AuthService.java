package com.meditrack.service;

import com.meditrack.dto.AuthDtos.ChangePasswordRequest;
import com.meditrack.dto.AuthDtos.LoginRequest;
import com.meditrack.dto.AuthDtos.LoginResponse;
import com.meditrack.dto.AuthDtos.UserDto;
import com.meditrack.entity.User;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.UserMapper;
import com.meditrack.repository.UserRepository;
import com.meditrack.security.CustomUserDetails;
import com.meditrack.security.JwtService;
import com.meditrack.security.SecurityUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager, JwtService jwtService,
                       UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Checks the e-mail and password (Spring Security compares the BCrypt hash) and, if correct,
     * returns a signed JWT that the frontend sends with every later request.
     * Wrong credentials throw BadCredentialsException, which becomes HTTP 401.
     */
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim(), request.password()));
        CustomUserDetails principal = (CustomUserDetails) authentication.getPrincipal();
        User user = loadUser(principal.getId());
        String token = jwtService.generateToken(principal.getEmail(), principal.getRole());
        return new LoginResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserMapper.toDto(user));
    }

    @Transactional(readOnly = true)
    public UserDto me() {
        return UserMapper.toDto(loadUser(SecurityUtils.currentUser().getId()));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User user = loadUser(SecurityUtils.currentUser().getId());
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("The new password must be different from the current password");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private User loadUser(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
}
