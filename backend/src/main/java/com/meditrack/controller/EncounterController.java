package com.meditrack.controller;

import com.meditrack.dto.EncounterDtos.EncounterDto;
import com.meditrack.dto.EncounterDtos.EncounterRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.service.EncounterService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Clinical encounters. Receptionists have no access at all (clinical data). Doctors read and write
 * their own; admins can do everything.
 */
@RestController
@RequestMapping("/api/encounters")
@PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
public class EncounterController {

    private final EncounterService encounterService;

    public EncounterController(EncounterService encounterService) {
        this.encounterService = encounterService;
    }

    @GetMapping
    public PageResponse<EncounterDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long doctorId,
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @PageableDefault(size = 10, sort = "encounterDate", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return encounterService.search(q, doctorId, patientId, from, to, pageable);
    }

    @GetMapping("/{id}")
    public EncounterDto get(@PathVariable Long id) {
        return encounterService.get(id);
    }

    @PostMapping
    public ResponseEntity<EncounterDto> create(@Valid @RequestBody EncounterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(encounterService.create(request));
    }

    @PutMapping("/{id}")
    public EncounterDto update(@PathVariable Long id, @Valid @RequestBody EncounterRequest request) {
        return encounterService.update(id, request);
    }
}
