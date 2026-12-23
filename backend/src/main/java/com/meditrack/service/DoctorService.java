package com.meditrack.service;

import com.meditrack.dto.DoctorDtos.DoctorDto;
import com.meditrack.dto.DoctorDtos.DoctorRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Enums.DoctorStatus;
import com.meditrack.exception.ApiExceptions.ConflictException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.DoctorMapper;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.DoctorRepository;
import com.meditrack.repository.EncounterRepository;
import com.meditrack.repository.Specifications;
import com.meditrack.security.CustomUserDetails;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final EncounterRepository encounterRepository;

    public DoctorService(DoctorRepository doctorRepository, AppointmentRepository appointmentRepository,
                         EncounterRepository encounterRepository) {
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.encounterRepository = encounterRepository;
    }

    public PageResponse<DoctorDto> search(String q, DoctorStatus status, Pageable pageable) {
        Page<Doctor> page = doctorRepository.findAll(Specifications.doctors(q, status), pageable);
        return PageResponse.from(page.map(DoctorMapper::toDto));
    }

    public DoctorDto get(Long id) {
        return DoctorMapper.toDto(findEntity(id));
    }

    @Transactional
    public DoctorDto create(DoctorRequest request) {
        if (doctorRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new ConflictException("A doctor with this email already exists");
        }
        Doctor doctor = new Doctor();
        DoctorMapper.apply(request, doctor);
        return DoctorMapper.toDto(doctorRepository.save(doctor));
    }

    @Transactional
    public DoctorDto update(Long id, DoctorRequest request) {
        Doctor doctor = findEntity(id);
        if (doctorRepository.existsByEmailIgnoreCaseAndIdNot(request.email().trim(), id)) {
            throw new ConflictException("Another doctor already uses this email");
        }
        DoctorMapper.apply(request, doctor);
        return DoctorMapper.toDto(doctorRepository.save(doctor));
    }

    @Transactional
    public void delete(Long id) {
        Doctor doctor = findEntity(id);
        if (appointmentRepository.existsByDoctorId(id) || encounterRepository.existsByDoctorId(id)) {
            throw new ConflictException(
                    "This doctor has appointments or clinical records and cannot be deleted. Set the status to INACTIVE instead.");
        }
        doctorRepository.delete(doctor);
    }

    public Doctor findEntity(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id " + id));
    }

    /**
     * The doctor profile that belongs to the logged-in user. A doctor's login and doctor profile are
     * linked by the same e-mail address.
     */
    public Doctor requireCurrentDoctor() {
        CustomUserDetails user = SecurityUtils.currentUser();
        return doctorRepository.findByEmailIgnoreCase(user.getEmail())
                .orElseThrow(() -> new AccessDeniedException(
                        "No doctor profile is linked to this account (the doctor profile must use the same email)"));
    }
}
