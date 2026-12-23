package com.meditrack.controller;

import com.meditrack.dto.PageResponse;
import com.meditrack.dto.PatientDtos.PatientDto;
import com.meditrack.dto.PatientDtos.PatientHistoryDto;
import com.meditrack.dto.PatientDtos.PatientRequest;
import com.meditrack.entity.Enums.Gender;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Patients.
 * Admin: everything. Receptionist: register, search, view, edit (no delete). Doctor: view assigned patients only.
 *
 * List parameters: q (name, id, email, phone), status, gender, page (from 0), size, sort (for example sort=lastName,asc).
 */
@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST')")
    public PageResponse<PatientDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) PatientStatus status,
            @RequestParam(required = false) Gender gender,
            @PageableDefault(size = 10, sort = "id") Pageable pageable) {
        return patientService.search(q, status, gender, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST')")
    public PatientDto get(@PathVariable Long id) {
        return patientService.get(id);
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR','RECEPTIONIST')")
    public PatientHistoryDto history(@PathVariable Long id) {
        return patientService.history(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST')")
    public ResponseEntity<PatientDto> create(@Valid @RequestBody PatientRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(patientService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','RECEPTIONIST')")
    public PatientDto update(@PathVariable Long id, @Valid @RequestBody PatientRequest request) {
        return patientService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        patientService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
