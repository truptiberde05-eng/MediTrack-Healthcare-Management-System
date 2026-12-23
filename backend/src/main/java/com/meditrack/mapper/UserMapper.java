package com.meditrack.mapper;

import com.meditrack.dto.AuthDtos.UserDto;
import com.meditrack.entity.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getRole().getName(), u.isEnabled(),
                u.getCreatedAt());
    }
}
