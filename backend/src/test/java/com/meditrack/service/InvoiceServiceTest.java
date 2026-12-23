package com.meditrack.service;

import com.meditrack.dto.InvoiceDtos.InvoiceRequest;
import com.meditrack.dto.InvoiceDtos.PaymentStatusRequest;
import com.meditrack.entity.Enums.PaymentMethod;
import com.meditrack.entity.Enums.PaymentStatus;
import com.meditrack.entity.Invoice;
import com.meditrack.entity.InvoiceItem;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.InvoiceRepository;
import com.meditrack.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InvoiceServiceTest {

    @Mock InvoiceRepository invoiceRepository;
    @Mock PatientRepository patientRepository;
    @Mock AppointmentRepository appointmentRepository;
    @Mock DoctorService doctorService;
    @InjectMocks InvoiceService service;

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private static InvoiceItem item(String price, int qty) {
        InvoiceItem i = new InvoiceItem();
        i.setDescription("Lab test");
        i.setUnitPrice(bd(price));
        i.setQuantity(qty);
        return i;
    }

    private static Invoice invoiceWithTotal(String total) {
        Invoice invoice = new Invoice();
        invoice.setTotalAmount(bd(total));
        return invoice;
    }

    @Test
    void totalAddsAllChargesAndLineItems() {
        BigDecimal total = InvoiceService.calculateTotal(bd("500"), bd("1200.50"), bd("99.50"), List.of(item("350", 2), item("100.25", 1)));
        assertEquals(bd("2600.25"), total);
    }

    @Test
    void totalWithoutItemsIsTheSumOfTheThreeCharges() {
        assertEquals(bd("700.00"), InvoiceService.calculateTotal(bd("500"), bd("100"), bd("100"), List.of()));
    }

    @Test
    void paidInvoiceRecordsTheFullTotal() {
        Invoice invoice = invoiceWithTotal("1000.00");
        InvoiceService.applyPayment(invoice, PaymentStatus.PAID, PaymentMethod.CASH, null);
        assertEquals(PaymentStatus.PAID, invoice.getPaymentStatus());
        assertEquals(bd("1000.00"), invoice.getAmountPaid());
        assertEquals(PaymentMethod.CASH, invoice.getPaymentMethod());
    }

    @Test
    void paidInvoiceNeedsAPaymentMethod() {
        assertThrows(BadRequestException.class, () -> InvoiceService.applyPayment(invoiceWithTotal("1000.00"), PaymentStatus.PAID, null, null));
    }

    @Test
    void partialPaymentMustBeBetweenZeroAndTotal() {
        assertThrows(BadRequestException.class, () -> InvoiceService.applyPayment(invoiceWithTotal("1000.00"), PaymentStatus.PARTIALLY_PAID, PaymentMethod.UPI, bd("0")));
        assertThrows(BadRequestException.class, () -> InvoiceService.applyPayment(invoiceWithTotal("1000.00"), PaymentStatus.PARTIALLY_PAID, PaymentMethod.UPI, bd("1000")));
        assertThrows(BadRequestException.class, () -> InvoiceService.applyPayment(invoiceWithTotal("1000.00"), PaymentStatus.PARTIALLY_PAID, PaymentMethod.UPI, null));
        Invoice ok = invoiceWithTotal("1000.00");
        InvoiceService.applyPayment(ok, PaymentStatus.PARTIALLY_PAID, PaymentMethod.UPI, bd("400"));
        assertEquals(bd("400.00"), ok.getAmountPaid());
        assertEquals(PaymentStatus.PARTIALLY_PAID, ok.getPaymentStatus());
    }

    @Test
    void pendingAndCancelledInvoicesHaveNothingPaid() {
        Invoice invoice = invoiceWithTotal("1000.00");
        invoice.setAmountPaid(bd("250"));
        InvoiceService.applyPayment(invoice, PaymentStatus.CANCELLED, null, null);
        assertEquals(0, invoice.getAmountPaid().compareTo(BigDecimal.ZERO));
        InvoiceService.applyPayment(invoice, PaymentStatus.PENDING, null, null);
        assertEquals(0, invoice.getAmountPaid().compareTo(BigDecimal.ZERO));
    }

    @Test
    void createFailsForAnUnknownPatient() {
        when(patientRepository.findById(99L)).thenReturn(Optional.empty());
        InvoiceRequest request = new InvoiceRequest(99L, null, bd("500"), null, null, null, null, null, null, null);
        assertThrows(ResourceNotFoundException.class, () -> service.create(request));
        verify(invoiceRepository, never()).save(any());
    }

    @Test
    void cancelledInvoiceCannotBeChanged() {
        Invoice invoice = invoiceWithTotal("1000.00");
        invoice.setPaymentStatus(PaymentStatus.CANCELLED);
        when(invoiceRepository.findById(5L)).thenReturn(Optional.of(invoice));
        assertThrows(BadRequestException.class,
                () -> service.updatePaymentStatus(5L, new PaymentStatusRequest(PaymentStatus.PAID, PaymentMethod.CASH, null)));
        verify(invoiceRepository, never()).save(any());
    }
}
