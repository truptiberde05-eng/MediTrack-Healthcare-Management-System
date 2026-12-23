package com.meditrack.service;

import com.meditrack.dto.AppointmentDtos.AppointmentDto;
import com.meditrack.dto.AppointmentDtos.AppointmentRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.entity.Appointment;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Enums.AppointmentStatus;
import com.meditrack.entity.Enums.DoctorStatus;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Patient;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ConflictException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.AppointmentMapper;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.InvoiceRepository;
import com.meditrack.repository.PatientRepository;
import com.meditrack.repository.Specifications;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class AppointmentService {

    /** Every appointment occupies a 30 minute slot of the doctor's day. */
    public static final int SLOT_MINUTES = 30;

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final InvoiceRepository invoiceRepository;
    private final DoctorService doctorService;

    public AppointmentService(AppointmentRepository appointmentRepository, PatientRepository patientRepository,
                              InvoiceRepository invoiceRepository, DoctorService doctorService) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.invoiceRepository = invoiceRepository;
        this.doctorService = doctorService;
    }

    public PageResponse<AppointmentDto> search(String q, Long doctorId, Long patientId, AppointmentStatus status,
                                               LocalDate date, LocalDate from, LocalDate to, Pageable pageable) {
        Long effectiveDoctorId = doctorId;
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            // A doctor only ever sees their own appointments, whatever the client asks for.
            effectiveDoctorId = doctorService.requireCurrentDoctor().getId();
        }
        Page<Appointment> page = appointmentRepository.findAll(
                Specifications.appointments(q, effectiveDoctorId, patientId, status, date, from, to), pageable);
        return PageResponse.from(page.map(AppointmentMapper::toDto));
    }

    public AppointmentDto get(Long id) {
        Appointment appointment = findEntity(id);
        assertDoctorOwns(appointment);
        return AppointmentMapper.toDto(appointment);
    }

    @Transactional
    public AppointmentDto create(AppointmentRequest request) {
        Patient patient = findActivePatient(request.patientId());
        Doctor doctor = findBookableDoctor(request.doctorId());
        validateNotInPast(request.appointmentDate(), request.appointmentTime());
        ensureNoConflict(doctor, request.appointmentDate(), request.appointmentTime(), null);

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDate(request.appointmentDate());
        appointment.setAppointmentTime(request.appointmentTime());
        appointment.setReason(request.reason().trim());
        appointment.setNotes(blankToNull(request.notes()));
        appointment.setStatus(AppointmentStatus.SCHEDULED);
        return AppointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    /** Edit or reschedule. Only appointments that have not happened yet can be changed. */
    @Transactional
    public AppointmentDto update(Long id, AppointmentRequest request) {
        Appointment appointment = findEntity(id);
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED && appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new BadRequestException("Only scheduled or confirmed appointments can be edited (this one is "
                    + appointment.getStatus() + ")");
        }
        Patient patient = findActivePatient(request.patientId());
        Doctor doctor = findBookableDoctor(request.doctorId());
        validateNotInPast(request.appointmentDate(), request.appointmentTime());
        ensureNoConflict(doctor, request.appointmentDate(), request.appointmentTime(), id);

        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDate(request.appointmentDate());
        appointment.setAppointmentTime(request.appointmentTime());
        appointment.setReason(request.reason().trim());
        appointment.setNotes(blankToNull(request.notes()));
        return AppointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentDto updateStatus(Long id, AppointmentStatus target) {
        Appointment appointment = findEntity(id);
        assertDoctorOwns(appointment);
        AppointmentStatus current = appointment.getStatus();
        if (!isTransitionAllowed(current, target)) {
            throw new BadRequestException("An appointment cannot be changed from " + current + " to " + target);
        }
        String role = SecurityUtils.currentUser().getRole();
        if (!roleMaySet(role, target)) {
            throw new AccessDeniedException("Your role is not allowed to set the status " + target);
        }
        appointment.setStatus(target);
        return AppointmentMapper.toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public void delete(Long id) {
        Appointment appointment = findEntity(id);
        if (invoiceRepository.existsByAppointmentId(id)) {
            throw new ConflictException("This appointment has an invoice and cannot be deleted. Cancel it instead.");
        }
        appointmentRepository.delete(appointment);
    }

    // ------------------------------------------------------------ business rules

    /** SCHEDULED -> anything; CONFIRMED -> COMPLETED / CANCELLED / NO_SHOW; finished states never change. */
    public static boolean isTransitionAllowed(AppointmentStatus from, AppointmentStatus to) {
        if (from == to) {
            return false;
        }
        return switch (from) {
            case SCHEDULED -> to != AppointmentStatus.SCHEDULED;
            case CONFIRMED -> to == AppointmentStatus.COMPLETED || to == AppointmentStatus.CANCELLED
                    || to == AppointmentStatus.NO_SHOW;
            case COMPLETED, CANCELLED, NO_SHOW -> false;
        };
    }

    /** Receptionists confirm/cancel, doctors confirm/complete/mark no-show, admins can do all. */
    public static boolean roleMaySet(String role, AppointmentStatus target) {
        if (role == null) {
            return false;
        }
        return switch (role) {
            case RoleNames.ADMIN -> true;
            case RoleNames.RECEPTIONIST -> target == AppointmentStatus.CONFIRMED || target == AppointmentStatus.CANCELLED;
            case RoleNames.DOCTOR -> target == AppointmentStatus.CONFIRMED || target == AppointmentStatus.COMPLETED
                    || target == AppointmentStatus.NO_SHOW;
            default -> false;
        };
    }

    static void validateNotInPast(LocalDate date, LocalTime time) {
        LocalDateTime requested = LocalDateTime.of(date, time);
        if (requested.isBefore(LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES))) {
            throw new BadRequestException("Appointment date and time cannot be in the past");
        }
    }

    /** Rejects the booking if the doctor already has an active appointment within 30 minutes of the requested time. */
    void ensureNoConflict(Doctor doctor, LocalDate date, LocalTime time, Long ignoreAppointmentId) {
        List<Appointment> sameDay = appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNotIn(
                doctor.getId(), date, List.of(AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW));
        for (Appointment other : sameDay) {
            if (other.getId() != null && other.getId().equals(ignoreAppointmentId)) {
                continue;
            }
            long minutesApart = Math.abs(Duration.between(other.getAppointmentTime(), time).toMinutes());
            if (minutesApart < SLOT_MINUTES) {
                throw new ConflictException(doctor.getFullName() + " already has an appointment at "
                        + other.getAppointmentTime().truncatedTo(ChronoUnit.MINUTES) + " on " + date
                        + ". Appointments last " + SLOT_MINUTES + " minutes - please choose another time.");
            }
        }
    }

    // ------------------------------------------------------------------ helpers

    Appointment findEntity(Long id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id " + id));
    }

    private Patient findActivePatient(Long patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id " + patientId));
        if (patient.getStatus() != PatientStatus.ACTIVE) {
            throw new BadRequestException("Appointments cannot be booked for an inactive patient");
        }
        return patient;
    }

    private Doctor findBookableDoctor(Long doctorId) {
        Doctor doctor = doctorService.findEntity(doctorId);
        if (doctor.getStatus() != DoctorStatus.ACTIVE) {
            throw new BadRequestException(doctor.getFullName() + " is not available for appointments (status: "
                    + doctor.getStatus() + ")");
        }
        return doctor;
    }

    private void assertDoctorOwns(Appointment appointment) {
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Long myId = doctorService.requireCurrentDoctor().getId();
            if (!appointment.getDoctor().getId().equals(myId)) {
                throw new AccessDeniedException("This appointment belongs to another doctor");
            }
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
