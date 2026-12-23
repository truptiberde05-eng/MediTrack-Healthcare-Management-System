package com.meditrack.mapper;

import com.meditrack.dto.DoctorDtos.DoctorDto;
import com.meditrack.dto.DoctorDtos.DoctorRequest;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Enums.DoctorStatus;

public final class DoctorMapper {

    private DoctorMapper() {
    }

    public static String code(Long id) {
        return String.format("DOC-%04d", id);
    }

    public static DoctorDto toDto(Doctor d) {
        return new DoctorDto(d.getId(), code(d.getId()), d.getFullName(), d.getEmail(), d.getPhone(),
                d.getSpecialization(), d.getQualification(), d.getExperienceYears(), d.getAvailability(),
                d.getStatus());
    }

    public static void apply(DoctorRequest r, Doctor d) {
        d.setFullName(r.fullName().trim());
        d.setEmail(r.email().trim().toLowerCase());
        d.setPhone(r.phone().trim());
        d.setSpecialization(r.specialization().trim());
        d.setQualification(r.qualification().trim());
        d.setExperienceYears(r.experienceYears());
        d.setAvailability(r.availability().trim());
        if (r.status() != null) {
            d.setStatus(r.status());
        } else if (d.getStatus() == null) {
            d.setStatus(DoctorStatus.ACTIVE);
        }
    }
}
