package com.meditrack.repository;

import com.meditrack.entity.Appointment;
import com.meditrack.entity.Enums.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long>, JpaSpecificationExecutor<Appointment> {

    /** Used by the double-booking check: all of a doctor's appointments on a day, except the given statuses. */
    List<Appointment> findByDoctorIdAndAppointmentDateAndStatusNotIn(Long doctorId, LocalDate date,
                                                                     Collection<AppointmentStatus> excludedStatuses);

    List<Appointment> findByPatientIdOrderByAppointmentDateDescAppointmentTimeDesc(Long patientId);

    boolean existsByPatientId(Long patientId);

    boolean existsByDoctorId(Long doctorId);
}
