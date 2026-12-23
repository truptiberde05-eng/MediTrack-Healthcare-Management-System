package com.meditrack.config;

import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Role;
import com.meditrack.entity.User;
import com.meditrack.repository.RoleRepository;
import com.meditrack.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates up to three DEMO login accounts at startup. The passwords are NOT in the source code:
 * they come from configuration (app.demo.*-password / DEMO_*_PASSWORD). An account is created only
 * when its password is configured and no user with that e-mail exists yet. Passwords are hashed
 * with BCrypt before they are saved.
 *
 * These accounts are for local learning only. Do not configure them on a real system.
 */
@Component
public class DemoUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    private final String adminPassword;
    private final String doctorPassword;
    private final String receptionistPassword;

    public DemoUserSeeder(UserRepository userRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder,
                          @Value("${app.demo.admin-password:}") String adminPassword,
                          @Value("${app.demo.doctor-password:}") String doctorPassword,
                          @Value("${app.demo.receptionist-password:}") String receptionistPassword) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminPassword = adminPassword;
        this.doctorPassword = doctorPassword;
        this.receptionistPassword = receptionistPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        createIfMissing("System Administrator", "admin@meditrack.com", adminPassword, RoleNames.ADMIN);
        // Same email as the doctor profile "Dr. Priya Nair" in the seed data, which links the two.
        createIfMissing("Dr. Priya Nair", "doctor@meditrack.com", doctorPassword, RoleNames.DOCTOR);
        createIfMissing("Riya Front Desk", "reception@meditrack.com", receptionistPassword, RoleNames.RECEPTIONIST);
    }

    private void createIfMissing(String fullName, String email, String password, String roleName) {
        if (password == null || password.isBlank()) {
            log.info("No demo password configured for {} - account not created.", email);
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        create(fullName, email, password, roleName);
        log.info("Created demo account {}", email);
    }

    private void create(String fullName, String email, String password, String roleName) {
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalStateException(
                        "Role " + roleName + " is missing. Did data.sql run? (see PROJECT_SETUP.md)"));
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        user.setEnabled(true);
        userRepository.save(user);
    }
}
