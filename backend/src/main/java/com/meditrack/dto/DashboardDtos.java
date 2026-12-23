package com.meditrack.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record DailyCount(LocalDate date, long count) {
    }

    /**
     * Fields that do not apply to the caller's role are null (for example a receptionist
     * receives no billing numbers). The frontend only renders what is present.
     */
    public record DashboardStatsDto(
            String role,
            Long totalPatients,
            Long totalDoctors,
            long todaysAppointments,
            long completedAppointments,
            long pendingAppointments,
            Long outstandingBillsCount,
            BigDecimal outstandingBillsAmount,
            Map<String, Long> appointmentsByStatus,
            List<DailyCount> appointmentsLast7Days,
            Map<String, Long> invoicesByStatus,
            List<AppointmentDtos.AppointmentDto> upcomingAppointments) {
    }
}
