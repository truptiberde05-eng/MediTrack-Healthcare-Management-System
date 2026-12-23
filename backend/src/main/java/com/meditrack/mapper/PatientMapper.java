package com.meditrack.mapper;

import com.meditrack.dto.PatientDtos.PatientDto;
import com.meditrack.dto.PatientDtos.PatientRequest;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.entity.Patient;

import java.time.LocalDate;
import java.time.Period;

/** Converts between the Patient entity and its DTOs. Entities never leave the service layer. */
public final class PatientMapper {

    private PatientMapper() {
    }

    public static String code(Long id) {
        return String.format("PAT-%04d", id);
    }

    public static PatientDto toDto(Patient p) {
        return new PatientDto(
                p.getId(),
                code(p.getId()),
                p.getFirstName(),
                p.getLastName(),
                p.getFirstName() + " " + p.getLastName(),
                p.getDateOfBirth(),
                Period.between(p.getDateOfBirth(), LocalDate.now()).getYears(),
                p.getGender(),
                p.getPhone(),
                p.getEmail(),
                p.getBloodGroup(),
                p.getAddress(),
                p.getEmergencyContactName(),
                p.getEmergencyContactPhone(),
                p.getRegistrationDate(),
                p.getStatus());
    }

    /** Copies the editable fields from the request onto the entity (used for create and update). */
    public static void apply(PatientRequest r, Patient p) {
        p.setFirstName(r.firstName().trim());
        p.setLastName(r.lastName().trim());
        p.setDateOfBirth(r.dateOfBirth());
        p.setGender(r.gender());
        p.setPhone(r.phone().trim());
        p.setEmail(r.email().trim().toLowerCase());
        p.setBloodGroup(r.bloodGroup() == null || r.bloodGroup().isBlank() ? null : r.bloodGroup());
        p.setAddress(r.address().trim());
        p.setEmergencyContactName(r.emergencyContactName().trim());
        p.setEmergencyContactPhone(r.emergencyContactPhone().trim());
        if (r.status() != null) {
            p.setStatus(r.status());
        } else if (p.getStatus() == null) {
            p.setStatus(PatientStatus.ACTIVE);
        }
    }
}
