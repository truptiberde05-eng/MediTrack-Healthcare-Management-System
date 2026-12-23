package com.meditrack.mapper;

import com.meditrack.dto.InvoiceDtos.InvoiceDto;
import com.meditrack.dto.InvoiceDtos.InvoiceItemDto;
import com.meditrack.entity.Invoice;
import com.meditrack.entity.InvoiceItem;

import java.math.BigDecimal;
import java.util.List;

public final class InvoiceMapper {

    private InvoiceMapper() {
    }

    public static String number(Long id) {
        return String.format("INV-%04d", id);
    }

    public static InvoiceItemDto toDto(InvoiceItem item) {
        return new InvoiceItemDto(item.getId(), item.getDescription(), item.getQuantity(), item.getUnitPrice(),
                item.lineTotal());
    }

    public static InvoiceDto toDto(Invoice i) {
        List<InvoiceItemDto> items = i.getItems().stream().map(InvoiceMapper::toDto).toList();
        BigDecimal itemsTotal = i.getItems().stream().map(InvoiceItem::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal balance = i.getTotalAmount().subtract(i.getAmountPaid()).max(BigDecimal.ZERO);
        return new InvoiceDto(
                i.getId(),
                number(i.getId()),
                i.getPatient().getId(),
                PatientMapper.code(i.getPatient().getId()),
                i.getPatient().getFirstName() + " " + i.getPatient().getLastName(),
                i.getAppointment() == null ? null : i.getAppointment().getId(),
                i.getConsultationFee(),
                i.getTreatmentCharges(),
                i.getAdditionalCharges(),
                itemsTotal,
                i.getTotalAmount(),
                i.getAmountPaid(),
                balance,
                i.getPaymentMethod(),
                i.getPaymentStatus(),
                i.getInvoiceDate(),
                items);
    }
}
