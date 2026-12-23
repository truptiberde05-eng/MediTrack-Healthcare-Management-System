package com.meditrack.service;

import com.meditrack.dto.InvoiceDtos.InvoiceDto;
import com.meditrack.dto.InvoiceDtos.InvoiceItemRequest;
import com.meditrack.dto.InvoiceDtos.InvoiceRequest;
import com.meditrack.dto.InvoiceDtos.PaymentStatusRequest;
import com.meditrack.dto.PageResponse;
import com.meditrack.entity.Appointment;
import com.meditrack.entity.Enums.PaymentMethod;
import com.meditrack.entity.Enums.PaymentStatus;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Invoice;
import com.meditrack.entity.InvoiceItem;
import com.meditrack.entity.Patient;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.mapper.InvoiceMapper;
import com.meditrack.repository.AppointmentRepository;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

/**
 * Billing. No real payments are processed: an invoice only records how much was paid, how, and its status.
 */
@Service
@Transactional(readOnly = true)
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorService doctorService;

    public InvoiceService(InvoiceRepository invoiceRepository, PatientRepository patientRepository,
                          AppointmentRepository appointmentRepository, DoctorService doctorService) {
        this.invoiceRepository = invoiceRepository;
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorService = doctorService;
    }

    public PageResponse<InvoiceDto> search(String q, Long patientId, PaymentStatus status, LocalDate from,
                                           LocalDate to, Pageable pageable) {
        Specification<Invoice> spec = Specifications.invoices(q, patientId, status, from, to);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            spec = spec.and(Specifications.invoicesOfDoctor(doctorService.requireCurrentDoctor().getId()));
        }
        Page<Invoice> page = invoiceRepository.findAll(spec, pageable);
        return PageResponse.from(page.map(InvoiceMapper::toDto));
    }

    public InvoiceDto get(Long id) {
        Invoice invoice = findEntity(id);
        if (SecurityUtils.hasRole(RoleNames.DOCTOR)) {
            Long myId = doctorService.requireCurrentDoctor().getId();
            Appointment appointment = invoice.getAppointment();
            if (appointment == null || !appointment.getDoctor().getId().equals(myId)) {
                throw new AccessDeniedException("You can only view invoices linked to your own appointments");
            }
        }
        return InvoiceMapper.toDto(invoice);
    }

    @Transactional
    public InvoiceDto create(InvoiceRequest request) {
        Patient patient = patientRepository.findById(request.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id " + request.patientId()));

        Invoice invoice = new Invoice();
        invoice.setPatient(patient);
        if (request.appointmentId() != null) {
            Appointment appointment = appointmentRepository.findById(request.appointmentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Appointment not found with id " + request.appointmentId()));
            if (!appointment.getPatient().getId().equals(patient.getId())) {
                throw new BadRequestException("The selected appointment belongs to a different patient");
            }
            invoice.setAppointment(appointment);
        }

        invoice.setConsultationFee(money(request.consultationFee()));
        invoice.setTreatmentCharges(money(request.treatmentCharges()));
        invoice.setAdditionalCharges(money(request.additionalCharges()));
        invoice.setInvoiceDate(request.invoiceDate() == null ? LocalDate.now() : request.invoiceDate());

        if (request.items() != null) {
            for (InvoiceItemRequest itemRequest : request.items()) {
                InvoiceItem item = new InvoiceItem();
                item.setDescription(itemRequest.description().trim());
                item.setQuantity(itemRequest.quantity());
                item.setUnitPrice(money(itemRequest.unitPrice()));
                invoice.addItem(item);
            }
        }

        BigDecimal total = calculateTotal(invoice.getConsultationFee(), invoice.getTreatmentCharges(),
                invoice.getAdditionalCharges(), invoice.getItems());
        if (total.signum() <= 0) {
            throw new BadRequestException("Invoice total must be greater than zero");
        }
        invoice.setTotalAmount(total);

        PaymentStatus status = request.paymentStatus() == null ? PaymentStatus.PENDING : request.paymentStatus();
        applyPayment(invoice, status, request.paymentMethod(), request.amountPaid());
        return InvoiceMapper.toDto(invoiceRepository.save(invoice));
    }

    @Transactional
    public InvoiceDto updatePaymentStatus(Long id, PaymentStatusRequest request) {
        Invoice invoice = findEntity(id);
        if (invoice.getPaymentStatus() == PaymentStatus.CANCELLED) {
            throw new BadRequestException("A cancelled invoice cannot be changed");
        }
        applyPayment(invoice, request.paymentStatus(), request.paymentMethod(), request.amountPaid());
        return InvoiceMapper.toDto(invoiceRepository.save(invoice));
    }

    // ------------------------------------------------------------ business rules

    /** total = consultation + treatment + additional + sum(quantity x unit price), rounded to 2 decimals. */
    public static BigDecimal calculateTotal(BigDecimal consultation, BigDecimal treatment, BigDecimal additional,
                                            List<InvoiceItem> items) {
        BigDecimal itemsTotal = items.stream().map(InvoiceItem::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return consultation.add(treatment).add(additional).add(itemsTotal).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Keeps status, method and amountPaid consistent:
     * PENDING -> nothing paid; PAID -> paid = total (method required);
     * PARTIALLY_PAID -> 0 < paid < total (method required); CANCELLED -> nothing paid.
     */
    static void applyPayment(Invoice invoice, PaymentStatus status, PaymentMethod method, BigDecimal amountPaid) {
        BigDecimal total = invoice.getTotalAmount();
        switch (status) {
            case PENDING -> {
                invoice.setAmountPaid(BigDecimal.ZERO.setScale(2));
                invoice.setPaymentMethod(method);
            }
            case PAID -> {
                if (method == null) {
                    throw new BadRequestException("Payment method is required when an invoice is marked as paid");
                }
                invoice.setAmountPaid(total);
                invoice.setPaymentMethod(method);
            }
            case PARTIALLY_PAID -> {
                if (method == null) {
                    throw new BadRequestException("Payment method is required for a partial payment");
                }
                if (amountPaid == null || amountPaid.signum() <= 0 || amountPaid.compareTo(total) >= 0) {
                    throw new BadRequestException(
                            "For a partial payment, the amount paid must be more than 0 and less than the total (" + total + ")");
                }
                invoice.setAmountPaid(money(amountPaid));
                invoice.setPaymentMethod(method);
            }
            case CANCELLED -> {
                invoice.setAmountPaid(BigDecimal.ZERO.setScale(2));
            }
        }
        invoice.setPaymentStatus(status);
    }

    private static BigDecimal money(BigDecimal value) {
        return (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP);
    }

    private Invoice findEntity(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id " + id));
    }
}
