package com.meditrack.service;

import com.meditrack.dto.AppointmentDtos.AppointmentDto;
import com.meditrack.dto.DashboardDtos.DailyCount;
import com.meditrack.dto.DashboardDtos.DashboardStatsDto;
import com.meditrack.entity.Appointment;
import com.meditrack.entity.Enums.AppointmentStatus;
import com.meditrack.entity.Enums.PaymentStatus;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Invoice;
import com.meditrack.mapper.AppointmentMapper;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.DoctorRepository;
import com.meditrack.repository.InvoiceRepository;
import com.meditrack.repository.PatientRepository;
import com.meditrack.repository.Specifications;
import com.meditrack.security.SecurityUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Builds the numbers shown on the dashboard. What is returned depends on the caller's role. */
@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final Set<AppointmentStatus> ACTIVE = EnumSet.of(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED);

    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final InvoiceRepository invoiceRepository;
    private final DoctorService doctorService;

    public DashboardService(PatientRepository patientRepository, DoctorRepository doctorRepository,
                            AppointmentRepository appointmentRepository, InvoiceRepository invoiceRepository,
                            DoctorService doctorService) {
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.invoiceRepository = invoiceRepository;
        this.doctorService = doctorService;
    }

    public DashboardStatsDto stats() {
        String role = SecurityUtils.currentUser().getRole();
        boolean isDoctor = RoleNames.DOCTOR.equals(role);
        boolean seesBilling = RoleNames.ADMIN.equals(role) || isDoctor;
        LocalDate today = LocalDate.now();
        Long doctorId = isDoctor ? doctorService.requireCurrentDoctor().getId() : null;

        // Patients / doctors
        Long totalPatients = isDoctor
                ? patientRepository.count(Specifications.patientsAssignedTo(doctorId))
                : patientRepository.count();
        Long totalDoctors = isDoctor ? null : doctorRepository.count();

        // Appointment counters (a doctor's counters only include their own appointments)
        long todays = appointmentRepository.count(
                Specifications.appointments(null, doctorId, null, null, today, null, null));
        long completedToday = appointmentRepository.count(
                Specifications.appointments(null, doctorId, null, AppointmentStatus.COMPLETED, today, null, null));
        long pending = 0;
        for (AppointmentStatus status : ACTIVE) {
            pending += appointmentRepository.count(
                    Specifications.appointments(null, doctorId, null, status, null, today, null));
        }

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (AppointmentStatus status : AppointmentStatus.values()) {
            byStatus.put(status.name(), appointmentRepository.count(
                    Specifications.appointments(null, doctorId, null, status, null, null, null)));
        }

        List<DailyCount> last7Days = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            last7Days.add(new DailyCount(day, appointmentRepository.count(
                    Specifications.appointments(null, doctorId, null, null, day, null, null))));
        }

        List<AppointmentDto> upcoming = appointmentRepository.findAll(
                        Specifications.appointments(null, doctorId, null, null, null, today, null),
                        PageRequest.of(0, 25, Sort.by("appointmentDate").ascending().and(Sort.by("appointmentTime").ascending())))
                .stream()
                .filter(a -> ACTIVE.contains(a.getStatus()))
                .limit(6)
                .map(AppointmentMapper::toDto)
                .toList();

        // Billing (admin and doctor only)
        Long outstandingCount = null;
        BigDecimal outstandingAmount = null;
        Map<String, Long> invoicesByStatus = null;
        if (seesBilling) {
            invoicesByStatus = new LinkedHashMap<>();
            long count = 0;
            BigDecimal amount = BigDecimal.ZERO;
            for (PaymentStatus status : PaymentStatus.values()) {
                Specification<Invoice> spec = Specifications.invoices(null, null, status, null, null);
                if (isDoctor) {
                    spec = spec.and(Specifications.invoicesOfDoctor(doctorId));
                }
                List<Invoice> invoices = invoiceRepository.findAll(spec);
                invoicesByStatus.put(status.name(), (long) invoices.size());
                if (status == PaymentStatus.PENDING || status == PaymentStatus.PARTIALLY_PAID) {
                    count += invoices.size();
                    for (Invoice invoice : invoices) {
                        amount = amount.add(invoice.getTotalAmount().subtract(invoice.getAmountPaid()));
                    }
                }
            }
            outstandingCount = count;
            outstandingAmount = amount;
        }

        return new DashboardStatsDto(role, totalPatients, totalDoctors, todays, completedToday, pending,
                outstandingCount, outstandingAmount, byStatus, last7Days, invoicesByStatus, upcoming);
    }
}
