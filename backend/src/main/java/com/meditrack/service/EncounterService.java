package com.meditrack.service;

import com.meditrack.dto.EncounterDtos.EncounterDto;
import com.meditrack.dto.EncounterDtos.EncounterRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Encounter;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Patient;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.EncounterMapper;
import com.meditrack.repository.EncounterRepository;
import com.meditrack.repository.PatientRepository;
import com.meditrack.repository.Specifications;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@Transactional(readOnly = true)
public class EncounterService {

    private final EncounterRepository encounterRepository;
    private final PatientRepository patientRepository;
    private final DoctorService doctorService;

    public EncounterService(EncounterRepository encounterRepository, PatientRepository patientRepository,
                            DoctorService doctorService) {
        this.encounterRepository = encounterRepository;
        this.patientRepository = patientRepository;
        this.doctorService = doctorService;
    }

    public PageResponse<EncounterDto> search(String q, Long doctorId, Long patientId, LocalDate from, LocalDate to,
                                             Pageable pageable) {
        Long effectiveDoctorId = doctorId;
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            effectiveDoctorId = doctorService.requireCurrentDoctor().getId();
        }
        Page<Encounter> page = encounterRepository.findAll(
                Specifications.encounters(q, effectiveDoctorId, patientId, from, to), pageable);
        return PageResponse.from(page.map(EncounterMapper::toDto));
    }

    public EncounterDto get(Long id) {
        Encounter encounter = findEntity(id);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Long myId = doctorService.requireCurrentDoctor().getId();
            // A doctor may read their own notes, and the earlier notes of patients assigned to them.
            if (!encounter.getDoctor().getId().equals(myId) && !isAssigned(myId, encounter.getPatient().getId())) {
                throw new AccessDeniedException("This encounter belongs to a patient who is not assigned to you");
            }
        }
        return EncounterMapper.toDto(encounter);
    }

    @Transactional
    public EncounterDto create(EncounterRequest request) {
        Doctor doctor;
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            doctor = doctorService.requireCurrentDoctor();
        } else {
            if (request.doctorId() == null) {
                throw new BadRequestException("Doctor is required");
            }
            doctor = doctorService.findEntity(request.doctorId());
        }
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id " + request.patientId()));
        if (SecurityUtils.hasRole(RoleNames.DOCTOR) && !isAssigned(doctor.getId(), patient.getId())) {
            throw new AccessDeniedException("This patient is not assigned to you");
        }

        Encounter encounter = new Encounter();
        encounter.setPatient(patient);
        encounter.setDoctor(doctor);
        EncounterMapper.apply(request, encounter);
        return EncounterMapper.toDto(encounterRepository.save(encounter));
    }

    @Transactional
    public EncounterDto update(Long id, EncounterRequest request) {
        Encounter encounter = findEntity(id);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Long myId = doctorService.requireCurrentDoctor().getId();
            if (!encounter.getDoctor().getId().equals(myId)) {
                throw new AccessDeniedException("You can only edit your own encounters");
            }
        }
        if (!encounter.getPatient().getId().equals(request.patientId())) {
            throw new BadRequestException("The patient of an existing encounter cannot be changed");
        }
        EncounterMapper.apply(request, encounter);
        return EncounterMapper.toDto(encounterRepository.save(encounter));
    }

    private Encounter findEntity(Long id) {
        return encounterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Encounter not found with id " + id));
    }

    private boolean isAssigned(Long doctorId, Long patientId) {
        Specification<Patient> spec = Specifications.patientsAssignedTo(doctorId)
                .and(Specifications.patientIdIs(patientId));
        return patientRepository.count(spec) > 0;
    }
}
