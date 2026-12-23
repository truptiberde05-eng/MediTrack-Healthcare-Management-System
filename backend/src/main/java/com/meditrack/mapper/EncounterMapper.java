package com.meditrack.mapper;

import com.meditrack.dto.EncounterDtos.EncounterDto;
import com.meditrack.dto.EncounterDtos.EncounterRequest;
import com.meditrack.entity.Encounter;

public final class EncounterMapper {

    private EncounterMapper() {
    }

    public static EncounterDto toDto(Encounter e) {
        return new EncounterDto(
                e.getId(),
                e.getPatient().getId(),
                PatientMapper.code(e.getPatient().getId()),
                e.getPatient().getFirstName() + " " + e.getPatient().getLastName(),
                e.getDoctor().getId(),
                e.getDoctor().getFullName(),
                e.getEncounterDate(),
                e.getChiefComplaint(),
                e.getSymptoms(),
                e.getDiagnosis(),
                e.getClinicalNotes(),
                e.getTreatmentPlan(),
                e.getPrescriptionNotes(),
                e.getFollowUpDate(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }

    /** Copies the clinical fields. Patient and doctor are set by the service. */
    public static void apply(EncounterRequest r, Encounter e) {
        e.setEncounterDate(r.encounterDate());
        e.setChiefComplaint(r.chiefComplaint().trim());
        e.setSymptoms(blankToNull(r.symptoms()));
        e.setDiagnosis(blankToNull(r.diagnosis()));
        e.setClinicalNotes(blankToNull(r.clinicalNotes()));
        e.setTreatmentPlan(blankToNull(r.treatmentPlan()));
        e.setPrescriptionNotes(blankToNull(r.prescriptionNotes()));
        e.setFollowUpDate(r.followUpDate());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
