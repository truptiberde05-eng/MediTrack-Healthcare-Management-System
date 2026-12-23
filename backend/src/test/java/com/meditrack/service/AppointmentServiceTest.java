package com.meditrack.service;

import com.meditrack.dto.AppointmentDtos.AppointmentDto;
import com.meditrack.dto.AppointmentDtos.AppointmentRequest;
import com.meditrack.entity.Appointment;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Enums.AppointmentStatus;
import com.meditrack.entity.Enums.DoctorStatus;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.entity.Enums.RoleNames;
import com.meditrack.entity.Patient;
import com.meditrack.exception.ApiExceptions.BadRequestException;
import com.meditrack.exception.ApiExceptions.ConflictException;
import com.meditrack.exception.ApiExceptions.ResourceNotFoundException;
import com.meditrack.repository.AppointmentRepository;
import com.meditrack.repository.InvoiceRepository;
import com.meditrack.repository.PatientRepository;
import com.meditrack.security.CustomUserDetails;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock AppointmentRepository appointmentRepository;
    @Mock PatientRepository patientRepository;
    @Mock InvoiceRepository invoiceRepository;
    @Mock DoctorService doctorService;
    @InjectMocks AppointmentService service;

    private static final LocalDate NEXT_WEEK = LocalDate.now().plusDays(7);

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private static void loginAs(String role) {
        CustomUserDetails user = new CustomUserDetails(1L, role.toLowerCase() + "@example.com", "hash", "Test " + role, role, true);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private static Patient patient(PatientStatus status) {
        Patient p = new Patient();
        p.setId(1L);
        p.setFirstName("Aarav");
        p.setLastName("Sharma");
        p.setStatus(status);
        return p;
    }

    private static Doctor doctor(DoctorStatus status) {
        Doctor d = new Doctor();
        d.setId(2L);
        d.setFullName("Dr. Priya Nair");
        d.setSpecialization("General Medicine");
        d.setStatus(status);
        return d;
    }

    private static Appointment appointmentAt(Long id, LocalTime time, AppointmentStatus status) {
        Appointment a = new Appointment();
        a.setId(id);
        a.setPatient(patient(PatientStatus.ACTIVE));
        a.setDoctor(doctor(DoctorStatus.ACTIVE));
        a.setAppointmentDate(NEXT_WEEK);
        a.setAppointmentTime(time);
        a.setReason("Checkup");
        a.setStatus(status);
        return a;
    }

    private static AppointmentRequest request(LocalDate date, LocalTime time) {
        return new AppointmentRequest(1L, 2L, date, time, "  Checkup  ", " ");
    }

    // ------------------------------------------------------------ pure rules

    @Test
    void scheduledCanMoveToAnyOtherStatus() {
        assertTrue(AppointmentService.isTransitionAllowed(AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED));
        assertTrue(AppointmentService.isTransitionAllowed(AppointmentStatus.SCHEDULED, AppointmentStatus.CANCELLED));
        assertFalse(AppointmentService.isTransitionAllowed(AppointmentStatus.SCHEDULED, AppointmentStatus.SCHEDULED));
    }

    @Test
    void confirmedCannotGoBackToScheduled() {
        assertFalse(AppointmentService.isTransitionAllowed(AppointmentStatus.CONFIRMED, AppointmentStatus.SCHEDULED));
        assertTrue(AppointmentService.isTransitionAllowed(AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED));
    }

    @Test
    void finishedAppointmentsNeverChange() {
        for (AppointmentStatus from : List.of(AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW)) {
            for (AppointmentStatus to : AppointmentStatus.values()) {
                assertFalse(AppointmentService.isTransitionAllowed(from, to), from + " -> " + to);
            }
        }
    }

    @Test
    void rolesMayOnlySetTheirOwnStatuses() {
        assertTrue(AppointmentService.roleMaySet(RoleNames.ADMIN, AppointmentStatus.NO_SHOW));
        assertTrue(AppointmentService.roleMaySet(RoleNames.RECEPTIONIST, AppointmentStatus.CANCELLED));
        assertFalse(AppointmentService.roleMaySet(RoleNames.RECEPTIONIST, AppointmentStatus.COMPLETED));
        assertTrue(AppointmentService.roleMaySet(RoleNames.DOCTOR, AppointmentStatus.COMPLETED));
        assertFalse(AppointmentService.roleMaySet(RoleNames.DOCTOR, AppointmentStatus.CANCELLED));
        assertFalse(AppointmentService.roleMaySet(null, AppointmentStatus.CONFIRMED));
    }

    // ------------------------------------------------------------ create

    @Test
    void createsAnAppointmentWhenTheSlotIsFree() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ACTIVE));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNotIn(anyLong(), any(), any())).thenReturn(List.of());
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> {
            Appointment saved = invocation.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        AppointmentDto dto = service.create(request(NEXT_WEEK, LocalTime.of(10, 0)));

        assertEquals(10L, dto.id());
        assertEquals(AppointmentStatus.SCHEDULED, dto.status());
        assertEquals("Checkup", dto.reason());
    }

    @Test
    void rejectsABookingWithin30MinutesOfAnotherOne() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ACTIVE));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNotIn(anyLong(), any(), any()))
                .thenReturn(List.of(appointmentAt(5L, LocalTime.of(10, 0), AppointmentStatus.SCHEDULED)));

        assertThrows(ConflictException.class, () -> service.create(request(NEXT_WEEK, LocalTime.of(10, 15))));
        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void allowsABookingExactly30MinutesAfterAnotherOne() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ACTIVE));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNotIn(anyLong(), any(), any()))
                .thenReturn(List.of(appointmentAt(5L, LocalTime.of(10, 0), AppointmentStatus.SCHEDULED)));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AppointmentDto dto = service.create(request(NEXT_WEEK, LocalTime.of(10, 30)));
        assertEquals(LocalTime.of(10, 30), dto.appointmentTime());
    }

    @Test
    void rejectsPastDates() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ACTIVE));
        assertThrows(BadRequestException.class, () -> service.create(request(LocalDate.now().minusDays(1), LocalTime.of(10, 0))));
    }

    @Test
    void rejectsInactivePatientAndUnavailableDoctor() {
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.INACTIVE)));
        assertThrows(BadRequestException.class, () -> service.create(request(NEXT_WEEK, LocalTime.of(10, 0))));

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ON_LEAVE));
        assertThrows(BadRequestException.class, () -> service.create(request(NEXT_WEEK, LocalTime.of(10, 0))));
    }

    @Test
    void rejectsAnUnknownPatient() {
        when(patientRepository.findById(1L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.create(request(NEXT_WEEK, LocalTime.of(10, 0))));
    }

    // ------------------------------------------------------------ update / status / delete

    @Test
    void completedAppointmentsCannotBeEdited() {
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.COMPLETED)));
        assertThrows(BadRequestException.class, () -> service.update(7L, request(NEXT_WEEK, LocalTime.of(11, 0))));
    }

    @Test
    void editingAnAppointmentIgnoresItsOwnSlot() {
        Appointment existing = appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.SCHEDULED);
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(existing));
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient(PatientStatus.ACTIVE)));
        when(doctorService.findEntity(2L)).thenReturn(doctor(DoctorStatus.ACTIVE));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNotIn(anyLong(), any(), any())).thenReturn(List.of(existing));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AppointmentDto dto = service.update(7L, request(NEXT_WEEK, LocalTime.of(9, 10)));
        assertEquals(LocalTime.of(9, 10), dto.appointmentTime());
    }

    @Test
    void receptionistCanCancelButNotComplete() {
        loginAs(RoleNames.RECEPTIONIST);
        Appointment appointment = appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.SCHEDULED);
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(appointment));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(AppointmentStatus.CANCELLED, service.updateStatus(7L, AppointmentStatus.CANCELLED).status());

        Appointment another = appointmentAt(8L, LocalTime.of(9, 0), AppointmentStatus.SCHEDULED);
        when(appointmentRepository.findById(8L)).thenReturn(Optional.of(another));
        assertThrows(AccessDeniedException.class, () -> service.updateStatus(8L, AppointmentStatus.COMPLETED));
    }

    @Test
    void invalidTransitionIsRejected() {
        loginAs(RoleNames.ADMIN);
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.COMPLETED)));
        assertThrows(BadRequestException.class, () -> service.updateStatus(7L, AppointmentStatus.CANCELLED));
    }

    @Test
    void doctorCannotTouchAnotherDoctorsAppointment() {
        loginAs(RoleNames.DOCTOR);
        Doctor me = doctor(DoctorStatus.ACTIVE);
        me.setId(99L);
        when(doctorService.requireCurrentDoctor()).thenReturn(me);
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.SCHEDULED)));
        assertThrows(AccessDeniedException.class, () -> service.updateStatus(7L, AppointmentStatus.CONFIRMED));
        verify(appointmentRepository, never()).save(any());
    }

    @Test
    void appointmentWithAnInvoiceCannotBeDeleted() {
        when(appointmentRepository.findById(7L)).thenReturn(Optional.of(appointmentAt(7L, LocalTime.of(9, 0), AppointmentStatus.SCHEDULED)));
        when(invoiceRepository.existsByAppointmentId(7L)).thenReturn(true);
        assertThrows(ConflictException.class, () -> service.delete(7L));
        verify(appointmentRepository, never())
        .delete(any(Appointment.class));
    }
}
