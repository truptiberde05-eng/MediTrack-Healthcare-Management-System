package com.meditrack.config;

import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Role;
import com.meditrack.entity.User;
import com.meditrack.repository.RoleRepository;
import com.meditrack.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DemoUserSeederTest {

    @Mock UserRepository userRepository;
    @Mock RoleRepository roleRepository;
    @Mock PasswordEncoder passwordEncoder;

    private DemoUserSeeder seeder(String admin, String doctor, String reception) {
        return new DemoUserSeeder(userRepository, roleRepository, passwordEncoder, admin, doctor, reception);
    }

    @Test
    void createsNothingWhenNoPasswordsAreConfigured() {
        seeder("", "", "").run(null);
        verify(userRepository, never()).save(any());
    }

    @Test
    void createsOnlyTheConfiguredMissingAccountsAndHashesThePassword() {
        Role role = new Role();
        role.setName(RoleNames.ADMIN);
        when(userRepository.existsByEmailIgnoreCase("admin@meditrack.com")).thenReturn(false);
        when(roleRepository.findByName(RoleNames.ADMIN)).thenReturn(Optional.of(role));
        when(passwordEncoder.encode("test-only-value")).thenReturn("hashed");

        seeder("test-only-value", "", "").run(null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(1)).save(saved.capture());
        assertEquals("admin@meditrack.com", saved.getValue().getEmail());
        assertEquals("hashed", saved.getValue().getPasswordHash());
    }

    @Test
    void doesNotOverwriteAnExistingAccount() {
        when(userRepository.existsByEmailIgnoreCase(anyString())).thenReturn(true);
        seeder("a-test-value", "b-test-value", "c-test-value").run(null);
        verify(userRepository, never()).save(any());
    }
}
