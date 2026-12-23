package com.meditrack.mapper;

import com.meditrack.dto.AppointmentDtos.AppointmentDto;
import com.meditrack.entity.Appointment;

public final class AppointmentMapper {

    private AppointmentMapper() {
    }

    /** Must be called inside a transaction because patient and doctor are loaded lazily. */
    public static AppointmentDto toDto(Appointment a) {
        return new AppointmentDto(
                a.getId(),
                a.getPatient().getId(),
                PatientMapper.code(a.getPatient().getId()),
                a.getPatient().getFirstName() + " " + a.getPatient().getLastName(),
                a.getDoctor().getId(),
                a.getDoctor().getFullName(),
                a.getDoctor().getSpecialization(),
                a.getAppointmentDate(),
                a.getAppointmentTime(),
                a.getReason(),
                a.getNotes(),
                a.getStatus());
    }
}
