package com.meditrack.dto;

import com.meditrack.entity.Enums.DoctorStatus;
import com.meditrack.validation.ValidationPatterns;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class DoctorDtos {

    private DoctorDtos() {
    }

    public record DoctorRequest(
            @NotBlank(message = "Name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") @Size(max = 150) String email,
            @NotBlank(message = "Phone is required") @Pattern(regexp = ValidationPatterns.PHONE, message = ValidationPatterns.PHONE_MESSAGE) String phone,
            @NotBlank(message = "Specialisation is required") @Size(max = 100) String specialization,
            @NotBlank(message = "Qualification is required") @Size(max = 150) String qualification,
            @NotNull(message = "Experience is required") @Min(value = 0, message = "Experience cannot be negative")
            @Max(value = 60, message = "Experience cannot be more than 60 years") Integer experienceYears,
            @NotBlank(message = "Availability is required") @Size(max = 150) String availability,
            DoctorStatus status) {
    }

    public record DoctorDto(
            Long id,
            String doctorCode,
            String fullName,
            String email,
            String phone,
            String specialization,
            String qualification,
            int experienceYears,
            String availability,
            DoctorStatus status) {
    }
}
