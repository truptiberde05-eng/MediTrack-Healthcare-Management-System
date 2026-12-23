package com.meditrack.dto;

import com.meditrack.entity.Enums.AppointmentStatus;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public final class AppointmentDtos {

    private AppointmentDtos() {
    }

    public record AppointmentRequest(
            @NotNull(message = "Patient is required") Long patientId,
            @NotNull(message = "Doctor is required") Long doctorId,
            @NotNull(message = "Appointment date is required")
            @FutureOrPresent(message = "Appointment date cannot be in the past") LocalDate appointmentDate,
            @NotNull(message = "Appointment time is required") LocalTime appointmentTime,
            @NotBlank(message = "Reason for visit is required") @Size(max = 255) String reason,
            @Size(max = 2000, message = "Notes are too long") String notes) {
    }

    public record AppointmentStatusRequest(@NotNull(message = "Status is required") AppointmentStatus status) {
    }

    public record AppointmentDto(
            Long id,
            Long patientId,
            String patientCode,
            String patientName,
            Long doctorId,
            String doctorName,
            String specialization,
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            String reason,
            String notes,
            AppointmentStatus status) {
    }
}
