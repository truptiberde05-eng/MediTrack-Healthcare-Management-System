package com.meditrack.dto;

import com.meditrack.entity.Enums.PaymentMethod;
import com.meditrack.entity.Enums.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class InvoiceDtos {

    private InvoiceDtos() {
    }

    public record InvoiceItemRequest(
            @NotBlank(message = "Item description is required") @Size(max = 200) String description,
            @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
            @NotNull(message = "Unit price is required") @DecimalMin(value = "0.0", message = "Unit price cannot be negative")
            @DecimalMax(value = "10000000.00", message = "Unit price is too large") BigDecimal unitPrice) {
    }

    /**
     * Total is NOT sent by the client: the server computes
     * consultationFee + treatmentCharges + additionalCharges + sum(quantity x unitPrice).
     */
    public record InvoiceRequest(
            @NotNull(message = "Patient is required") Long patientId,
            Long appointmentId,
            @NotNull(message = "Consultation fee is required") @DecimalMin(value = "0.0", message = "Consultation fee cannot be negative")
            @DecimalMax(value = "10000000.00") BigDecimal consultationFee,
            @DecimalMin(value = "0.0", message = "Treatment charges cannot be negative") @DecimalMax(value = "10000000.00") BigDecimal treatmentCharges,
            @DecimalMin(value = "0.0", message = "Additional charges cannot be negative") @DecimalMax(value = "10000000.00") BigDecimal additionalCharges,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            @DecimalMin(value = "0.0", message = "Amount paid cannot be negative") BigDecimal amountPaid,
            LocalDate invoiceDate,
            @Valid List<InvoiceItemRequest> items) {
    }

    public record PaymentStatusRequest(
            @NotNull(message = "Payment status is required") PaymentStatus paymentStatus,
            PaymentMethod paymentMethod,
            @DecimalMin(value = "0.0", message = "Amount paid cannot be negative") BigDecimal amountPaid) {
    }

    public record InvoiceItemDto(Long id, String description, int quantity, BigDecimal unitPrice, BigDecimal lineTotal) {
    }

    public record InvoiceDto(
            Long id,
            String invoiceNumber,
            Long patientId,
            String patientCode,
            String patientName,
            Long appointmentId,
            BigDecimal consultationFee,
            BigDecimal treatmentCharges,
            BigDecimal additionalCharges,
            BigDecimal itemsTotal,
            BigDecimal totalAmount,
            BigDecimal amountPaid,
            BigDecimal balanceDue,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            LocalDate invoiceDate,
            List<InvoiceItemDto> items) {
    }
}
