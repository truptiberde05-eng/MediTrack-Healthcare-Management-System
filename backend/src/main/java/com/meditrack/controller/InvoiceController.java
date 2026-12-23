package com.meditrack.controller;

import com.meditrack.dto.InvoiceDtos.InvoiceDto;
import com.meditrack.dto.InvoiceDtos.InvoiceRequest;
import com.meditrack.dto.InvoiceDtos.PaymentStatusRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.entity.Enums.PaymentStatus;
import com.meditrack.service.InvoiceService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Billing. Admin manages invoices. A doctor may only VIEW invoices linked to their own appointments.
 * Receptionists have no access to billing.
 */
@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
    public PageResponse<InvoiceDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @PageableDefault(size = 10, sort = "invoiceDate", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return invoiceService.search(q, patientId, status, from, to, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DOCTOR')")
    public InvoiceDto get(@PathVariable Long id) {
        return invoiceService.get(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InvoiceDto> create(@Valid @RequestBody InvoiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(invoiceService.create(request));
    }

    @PatchMapping("/{id}/payment-status")
    @PreAuthorize("hasRole('ADMIN')")
    public InvoiceDto updatePaymentStatus(@PathVariable Long id, @Valid @RequestBody PaymentStatusRequest request) {
        return invoiceService.updatePaymentStatus(id, request);
    }
}
