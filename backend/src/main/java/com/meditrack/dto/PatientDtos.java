package com.meditrack.dto;

import com.meditrack.entity.Enums.Gender;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.validation.ValidationPatterns;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public final class PatientDtos {

    private PatientDtos() {
    }

    public record PatientRequest(
            @NotBlank(message = "First name is required") @Size(max = 60, message = "First name is too long") String firstName,
            @NotBlank(message = "Last name is required") @Size(max = 60, message = "Last name is too long") String lastName,
            @NotNull(message = "Date of birth is required") @Past(message = "Date of birth must be in the past") LocalDate dateOfBirth,
            @NotNull(message = "Gender is required") Gender gender,
            @NotBlank(message = "Phone is required") @Pattern(regexp = ValidationPatterns.PHONE, message = ValidationPatterns.PHONE_MESSAGE) String phone,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") @Size(max = 150) String email,
            @Pattern(regexp = ValidationPatterns.BLOOD_GROUP, message = ValidationPatterns.BLOOD_GROUP_MESSAGE) String bloodGroup,
            @NotBlank(message = "Address is required") @Size(max = 255, message = "Address is too long") String address,
            @NotBlank(message = "Emergency contact name is required") @Size(max = 100) String emergencyContactName,
            @NotBlank(message = "Emergency contact phone is required")
            @Pattern(regexp = ValidationPatterns.PHONE, message = ValidationPatterns.PHONE_MESSAGE) String emergencyContactPhone,
            PatientStatus status) {
    }

    public record PatientDto(
            Long id,
            String patientCode,
            String firstName,
            String lastName,
            String fullName,
            LocalDate dateOfBirth,
            int age,
            Gender gender,
            String phone,
            String email,
            String bloodGroup,
            String address,
            String emergencyContactName,
            String emergencyContactPhone,
            LocalDate registrationDate,
            PatientStatus status) {
    }

    /**
     * Everything we know about a patient: profile + appointment, encounter and billing history.
     * Which lists are filled depends on the caller's role (a receptionist never receives clinical or billing data).
     */
    public record PatientHistoryDto(
            PatientDto patient,
            List<AppointmentDtos.AppointmentDto> appointments,
            List<EncounterDtos.EncounterDto> encounters,
            List<InvoiceDtos.InvoiceDto> invoices) {
    }
}
