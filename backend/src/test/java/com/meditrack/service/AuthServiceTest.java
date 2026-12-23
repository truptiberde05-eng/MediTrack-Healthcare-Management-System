package com.meditrack.service;

import com.meditrack.dto.AuthDtos.ChangePasswordRequest;
import com.meditrack.dto.AuthDtos.LoginRequest;
import com.meditrack.dto.AuthDtos.LoginResponse;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Role;
import com.meditrack.entity.User;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.repository.UserRepository;
import com.meditrack.security.CustomUserDetails;
import com.meditrack.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock AuthenticationManager authenticationManager;
    @Mock JwtService jwtService;
    @Mock UserRepository userRepository;
    @Mock PasswordEncoder passwordEncoder;
    @InjectMocks AuthService service;

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    private static User user() {
        Role role = new Role();
        role.setName(RoleNames.DOCTOR);
        User u = new User();
        u.setId(4L);
        u.setFullName("Test Doctor");
        u.setEmail("doctor@example.com");
        u.setPasswordHash("stored-hash");
        u.setRole(role);
        u.setEnabled(true);
        return u;
    }

    private static CustomUserDetails principal() {
        return new CustomUserDetails(4L, "doctor@example.com", "stored-hash", "Test Doctor", RoleNames.DOCTOR, true);
    }

    @Test
    void loginReturnsATokenAndTheUser() {
        Authentication authentication = new UsernamePasswordAuthenticationToken(principal(), null);
        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(userRepository.findById(4L)).thenReturn(Optional.of(user()));
        when(jwtService.generateToken("doctor@example.com", RoleNames.DOCTOR)).thenReturn("signed-token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        LoginResponse response = service.login(new LoginRequest(" doctor@example.com ", "irrelevant"));

        assertEquals("signed-token", response.token());
        assertEquals("Bearer", response.tokenType());
        assertEquals("doctor@example.com", response.user().email());
        assertEquals(RoleNames.DOCTOR, response.user().role());
    }

    @Test
    void wrongCredentialsPropagateAsBadCredentials() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));
        assertThrows(BadCredentialsException.class, () -> service.login(new LoginRequest("a@b.co", "wrong")));
        verify(jwtService, never()).generateToken(any(), any());
    }

    private void loginContext() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(principal(), null, principal().getAuthorities()));
    }

    @Test
    void changePasswordRejectsAWrongCurrentPassword() {
        loginContext();
        when(userRepository.findById(4L)).thenReturn(Optional.of(user()));
        when(passwordEncoder.matches("wrong-current", "stored-hash")).thenReturn(false);
        assertThrows(BadRequestException.class, () -> service.changePassword(new ChangePasswordRequest("wrong-current", "Newer#Pass1")));
        verify(userRepository, never()).save(any());
    }

    @Test
    void changePasswordRejectsReusingTheSamePassword() {
        loginContext();
        when(userRepository.findById(4L)).thenReturn(Optional.of(user()));
        when(passwordEncoder.matches("same-one", "stored-hash")).thenReturn(true);
        assertThrows(BadRequestException.class, () -> service.changePassword(new ChangePasswordRequest("same-one", "same-one")));
    }

    @Test
    void changePasswordStoresOnlyTheHash() {
        loginContext();
        User u = user();
        when(userRepository.findById(4L)).thenReturn(Optional.of(u));
        when(passwordEncoder.matches("current-one", "stored-hash")).thenReturn(true);
        when(passwordEncoder.matches("Newer#Pass1", "stored-hash")).thenReturn(false);
        when(passwordEncoder.encode("Newer#Pass1")).thenReturn("new-hash");

        service.changePassword(new ChangePasswordRequest("current-one", "Newer#Pass1"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertEquals("new-hash", saved.getValue().getPasswordHash());
    }
}
