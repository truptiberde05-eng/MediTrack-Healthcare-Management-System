package com.meditrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class EncounterDtos {

    private EncounterDtos() {
    }

    /**
     * doctorId is optional: when a doctor creates an encounter the server uses the logged-in doctor.
     * An administrator must supply it.
     */
    public record EncounterRequest(
            @NotNull(message = "Patient is required") Long patientId,
            Long doctorId,
            @NotNull(message = "Encounter date is required")
            @PastOrPresent(message = "Encounter date cannot be in the future") LocalDate encounterDate,
            @NotBlank(message = "Chief complaint is required") @Size(max = 255) String chiefComplaint,
            @Size(max = 4000) String symptoms,
            @Size(max = 4000) String diagnosis,
            @Size(max = 4000) String clinicalNotes,
            @Size(max = 4000) String treatmentPlan,
            @Size(max = 4000) String prescriptionNotes,
            LocalDate followUpDate) {
    }

    public record EncounterDto(
            Long id,
            Long patientId,
            String patientCode,
            String patientName,
            Long doctorId,
            String doctorName,
            LocalDate encounterDate,
            String chiefComplaint,
            String symptoms,
            String diagnosis,
            String clinicalNotes,
            String treatmentPlan,
            String prescriptionNotes,
            LocalDate followUpDate,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
    }
}
