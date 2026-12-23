package com.meditrack.service;

import com.meditrack.dto.AuthDtos.UserCreateRequest;
import com.meditrack.dto.AuthDtos.UserDto;
import com.meditrack.dto.AuthDtos.UserUpdateRequest;
import com.meditrack.entity.Role;
import com.meditrack.entity.User;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ConflictException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.UserMapper;
import com.meditrack.repository.RoleRepository;
import com.meditrack.repository.UserRepository;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Administrator tools: list users, create users, change a user's name/role, enable/disable accounts. */
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserDto> list() {
        return userRepository.findAll(Sort.by("id")).stream().map(UserMapper::toDto).toList();
    }

    @Transactional
    public UserDto create(UserCreateRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A user with this email already exists");
        }
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(findRole(request.role()));
        user.setEnabled(true);
        return UserMapper.toDto(userRepository.save(user));
    }

    @Transactional
    public UserDto update(Long id, UserUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id " + id));
        boolean enabled = request.enabled() == null ? user.isEnabled() : request.enabled();

        boolean editingSelf = SecurityUtils.currentUser().getId().equals(id);
        if (editingSelf && (!enabled || !user.getRole().getName().equals(request.role()))) {
            throw new BadRequestException("You cannot change your own role or disable your own account");
        }
        user.setFullName(request.fullName().trim());
        user.setRole(findRole(request.role()));
        user.setEnabled(enabled);
        return UserMapper.toDto(userRepository.save(user));
    }

    private Role findRole(String name) {
        return roleRepository.findByName(name)
                .orElseThrow(() -> new BadRequestException("Unknown role: " + name));
    }
}
