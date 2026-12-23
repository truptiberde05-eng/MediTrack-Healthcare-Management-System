package com.meditrack.entity;

/**
 * Small enum types used by the entities. They are stored as text in PostgreSQL
 * (for example 'SCHEDULED'), which keeps the database easy to read in pgAdmin.
 * Java allows only one public top-level type per file, so these are nested here.
 */
public final class Enums {

    private Enums() {
    }

    public enum Gender { MALE, FEMALE, OTHER }

    public enum PatientStatus { ACTIVE, INACTIVE }

    public enum DoctorStatus { ACTIVE, INACTIVE, ON_LEAVE }

    public enum AppointmentStatus { SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW }

    public enum PaymentStatus { PAID, PENDING, PARTIALLY_PAID, CANCELLED }

    public enum PaymentMethod { CASH, CARD, UPI, INSURANCE, BANK_TRANSFER }

    /** Names of the three application roles (stored in the roles table). */
    public static final class RoleNames {
        public static final String ADMIN = "ADMIN";
        public static final String DOCTOR = "DOCTOR";
        public static final String RECEPTIONIST = "RECEPTIONIST";

        private RoleNames() {
        }
    }
}
