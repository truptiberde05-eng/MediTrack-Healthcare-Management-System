package com.meditrack.repository;

import com.meditrack.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface InvoiceRepository extends JpaRepository<Invoice, Long>, JpaSpecificationExecutor<Invoice> {

    boolean existsByPatientId(Long patientId);

    boolean existsByAppointmentId(Long appointmentId);
}
