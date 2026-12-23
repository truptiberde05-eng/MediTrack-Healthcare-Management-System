package com.meditrack.service;

import com.meditrack.dto.AppointmentDtos.AppointmentDto;
import com.meditrack.dto.EncounterDtos.EncounterDto;
import com.meditrack.dto.InvoiceDtos.InvoiceDto;
import com.meditrack.dto.PageResponse;
import com.meditrack.dto.PatientDtos.PatientDto;
import com.meditrack.dto.PatientDtos.PatientHistoryDto;
import com.meditrack.dto.PatientDtos.PatientRequest;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Enums.Gender;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Patient;
import com.meditrack.exception.ApiExceptions.ConflictException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.AppointmentMapper;
import com.meditrack.mapper.EncounterMapper;
import com.meditrack.mapper.InvoiceMapper;
import com.meditrack.mapper.PatientMapper;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.EncounterRepository;
import com.meditrack.repository.InvoiceRepository;
import com.meditrack.repository.PatientRepository;
import com.meditrack.repository.Specifications;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class PatientService {

    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final EncounterRepository encounterRepository;
    private final InvoiceRepository invoiceRepository;
    private final DoctorService doctorService;

    public PatientService(PatientRepository patientRepository, AppointmentRepository appointmentRepository,
                          EncounterRepository encounterRepository, InvoiceRepository invoiceRepository,
                          DoctorService doctorService) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.encounterRepository = encounterRepository;
        this.invoiceRepository = invoiceRepository;
        this.doctorService = doctorService;
    }

    /** Admin and receptionist see every patient; a doctor only sees patients assigned to them. */
    public PageResponse<PatientDto> search(String q, PatientStatus status, Gender gender, Pageable pageable) {
        Specification<Patient> spec = Specifications.patients(q, status, gender);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Doctor me = doctorService.requireCurrentDoctor();
            spec = spec.and(Specifications.patientsAssignedTo(me.getId()));
        }
        Page<Patient> page = patientRepository.findAll(spec, pageable);
        return PageResponse.from(page.map(PatientMapper::toDto));
    }

    public PatientDto get(Long id) {
        return PatientMapper.toDto(findAccessible(id));
    }

    @Transactional
    public PatientDto create(PatientRequest request) {
        if (patientRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new ConflictException("A patient with this email already exists");
        }
        Patient patient = new Patient();
        PatientMapper.apply(request, patient);
        return PatientMapper.toDto(patientRepository.save(patient));
    }

    @Transactional
    public PatientDto update(Long id, PatientRequest request) {
        Patient patient = findEntity(id);
        if (patientRepository.existsByEmailIgnoreCaseAndIdNot(request.email().trim(), id)) {
            throw new ConflictException("Another patient already uses this email");
        }
        PatientMapper.apply(request, patient);
        return PatientMapper.toDto(patientRepository.save(patient));
    }

    @Transactional
    public void delete(Long id) {
        Patient patient = findEntity(id);
        if (appointmentRepository.existsByPatientId(id) || encounterRepository.existsByPatientId(id)
                || invoiceRepository.existsByPatientId(id)) {
            throw new ConflictException(
                    "This patient has appointments, clinical or billing records and cannot be deleted. "
                            + "Set the status to INACTIVE instead.");
        }
        patientRepository.delete(patient);
    }

    /**
     * Profile + appointment, encounter and billing history, limited by role:
     * receptionist: appointments only; doctor: own appointments, all encounters, invoices of own appointments;
     * admin: everything.
     */
    public PatientHistoryDto history(Long id) {
        Patient patient = findAccessible(id);
        List<AppointmentDto> appointments;
        List<EncounterDto> encounters;
        List<InvoiceDto> invoices;

        if (SecurityUtils.hasRole(RoleNames.RECEPTIONIST)) {
            appointments = appointmentRepository.findByPatientIdOrderByAppointmentDateDescAppointmentTimeDesc(id)
                    .stream().map(AppointmentMapper::toDto).toList();
            encounters = Collections.emptyList();
            invoices = Collections.emptyList();
        } else if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Long doctorId = doctorService.requireCurrentDoctor().getId();
            appointments = appointmentRepository.findByPatientIdOrderByAppointmentDateDescAppointmentTimeDesc(id)
                    .stream().filter(a -> a.getDoctor().getId().equals(doctorId))
                    .map(AppointmentMapper::toDto).toList();
            encounters = encounterRepository.findByPatientIdOrderByEncounterDateDescIdDesc(id)
                    .stream().map(EncounterMapper::toDto).toList();
            invoices = invoiceRepository.findAll(Specifications.invoices(null, id, null, null, null)
                            .and(Specifications.invoicesOfDoctor(doctorId)))
                    .stream().map(InvoiceMapper::toDto).toList();
        } else {
            appointments = appointmentRepository.findByPatientIdOrderByAppointmentDateDescAppointmentTimeDesc(id)
                    .stream().map(AppointmentMapper::toDto).toList();
            encounters = encounterRepository.findByPatientIdOrderByEncounterDateDescIdDesc(id)
                    .stream().map(EncounterMapper::toDto).toList();
            invoices = invoiceRepository.findAll(Specifications.invoices(null, id, null, null, null))
                    .stream().map(InvoiceMapper::toDto).toList();
        }
        return new PatientHistoryDto(PatientMapper.toDto(patient), appointments, encounters, invoices);
    }

    public Patient findEntity(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id " + id));
    }

    /** Loads a patient and, for doctors, checks that the patient is one of theirs. */
    private Patient findAccessible(Long id) {
        Patient patient = findEntity(id);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Doctor me = doctorService.requireCurrentDoctor();
            Specification<Patient> assigned = Specifications.patientsAssignedTo(me.getId())
                    .and(Specifications.patientIdIs(id));
            if (patientRepository.count(assigned) == 0) {
                throw new AccessDeniedException("This patient is not assigned to you");
            }
        }
        return patient;
    }
}
