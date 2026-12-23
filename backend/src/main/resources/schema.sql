-- =====================================================================
-- MediTrack - PostgreSQL schema
-- Database name: meditrack   (create it first, see PROJECT_SETUP.md)
--
-- This file is idempotent: it is safe to run many times because every
-- statement uses IF NOT EXISTS. Spring Boot runs it automatically on
-- startup, and you can also run it by hand in pgAdmin's Query Tool.
--
-- All data in this project is FICTIONAL. Do not store real patient data.
-- =====================================================================

-- 1) roles ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id    SERIAL       PRIMARY KEY,
    name  VARCHAR(30)  NOT NULL UNIQUE,
    CONSTRAINT chk_roles_name CHECK (name IN ('ADMIN', 'DOCTOR', 'RECEPTIONIST'))
);

-- 2) users ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id             BIGSERIAL     PRIMARY KEY,
    full_name      VARCHAR(120)  NOT NULL,
    email          VARCHAR(150)  NOT NULL UNIQUE,
    password_hash  VARCHAR(100)  NOT NULL,          -- BCrypt hash, never plain text
    role_id        INTEGER       NOT NULL REFERENCES roles (id),
    enabled        BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role_id);

-- 3) patients ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
    id                       BIGSERIAL     PRIMARY KEY,
    first_name               VARCHAR(60)   NOT NULL,
    last_name                VARCHAR(60)   NOT NULL,
    date_of_birth            DATE          NOT NULL,
    gender                   VARCHAR(10)   NOT NULL,
    phone                    VARCHAR(20)   NOT NULL,
    email                    VARCHAR(150)  NOT NULL UNIQUE,
    blood_group              VARCHAR(5),
    address                  VARCHAR(255)  NOT NULL,
    emergency_contact_name   VARCHAR(100)  NOT NULL,
    emergency_contact_phone  VARCHAR(20)   NOT NULL,
    registration_date        DATE          NOT NULL DEFAULT CURRENT_DATE,
    status                   VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT chk_patients_gender CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    CONSTRAINT chk_patients_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT chk_patients_blood  CHECK (blood_group IS NULL
                                          OR blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-'))
);
CREATE INDEX IF NOT EXISTS idx_patients_name   ON patients (last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_patients_status ON patients (status);

-- 4) doctors ----------------------------------------------------------
-- A doctor's login account (users table) is matched to the doctor row by
-- e-mail address, so the e-mail must be the same in both tables.
CREATE TABLE IF NOT EXISTS doctors (
    id                BIGSERIAL     PRIMARY KEY,
    full_name         VARCHAR(120)  NOT NULL,
    email             VARCHAR(150)  NOT NULL UNIQUE,
    phone             VARCHAR(20)   NOT NULL,
    specialization    VARCHAR(100)  NOT NULL,
    qualification     VARCHAR(150)  NOT NULL,
    experience_years  INTEGER       NOT NULL DEFAULT 0,
    availability      VARCHAR(150)  NOT NULL,
    status            VARCHAR(10)   NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT chk_doctors_exp    CHECK (experience_years >= 0 AND experience_years <= 60),
    CONSTRAINT chk_doctors_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'ON_LEAVE'))
);
CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON doctors (specialization);

-- 5) appointments -----------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
    id                BIGSERIAL     PRIMARY KEY,
    patient_id        BIGINT        NOT NULL REFERENCES patients (id),
    doctor_id         BIGINT        NOT NULL REFERENCES doctors (id),
    appointment_date  DATE          NOT NULL,
    appointment_time  TIME          NOT NULL,
    reason            VARCHAR(255)  NOT NULL,
    notes             TEXT,
    status            VARCHAR(15)   NOT NULL DEFAULT 'SCHEDULED',
    created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_appointments_status CHECK
        (status IN ('SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'))
);
CREATE INDEX IF NOT EXISTS idx_appt_patient     ON appointments (patient_id);
CREATE INDEX IF NOT EXISTS idx_appt_doctor_date ON appointments (doctor_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appt_status      ON appointments (status);
-- Safety net against double booking: one active appointment per doctor per slot.
-- (The Java service also checks overlapping 30-minute slots and gives a friendly message.)
CREATE UNIQUE INDEX IF NOT EXISTS uq_appt_doctor_slot
    ON appointments (doctor_id, appointment_date, appointment_time)
    WHERE status NOT IN ('CANCELLED', 'NO_SHOW');

-- 6) encounters (clinical documentation) ------------------------------
CREATE TABLE IF NOT EXISTS encounters (
    id                  BIGSERIAL     PRIMARY KEY,
    patient_id          BIGINT        NOT NULL REFERENCES patients (id),
    doctor_id           BIGINT        NOT NULL REFERENCES doctors (id),
    encounter_date      DATE          NOT NULL,
    chief_complaint     VARCHAR(255)  NOT NULL,
    symptoms            TEXT,
    diagnosis           TEXT,
    clinical_notes      TEXT,
    treatment_plan      TEXT,
    prescription_notes  TEXT,
    follow_up_date      DATE,
    created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_enc_patient ON encounters (patient_id, encounter_date);
CREATE INDEX IF NOT EXISTS idx_enc_doctor  ON encounters (doctor_id, encounter_date);

-- 7) invoices ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
    id                 BIGSERIAL      PRIMARY KEY,
    patient_id         BIGINT         NOT NULL REFERENCES patients (id),
    appointment_id     BIGINT         REFERENCES appointments (id),
    consultation_fee   NUMERIC(10,2)  NOT NULL DEFAULT 0,
    treatment_charges  NUMERIC(10,2)  NOT NULL DEFAULT 0,
    additional_charges NUMERIC(10,2)  NOT NULL DEFAULT 0,
    total_amount       NUMERIC(12,2)  NOT NULL,
    amount_paid        NUMERIC(12,2)  NOT NULL DEFAULT 0,
    payment_method     VARCHAR(20),
    payment_status     VARCHAR(15)    NOT NULL DEFAULT 'PENDING',
    invoice_date       DATE           NOT NULL DEFAULT CURRENT_DATE,
    created_at         TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_inv_amounts CHECK (consultation_fee >= 0 AND treatment_charges >= 0
                                      AND additional_charges >= 0 AND total_amount >= 0
                                      AND amount_paid >= 0),
    CONSTRAINT chk_inv_method  CHECK (payment_method IS NULL
                                      OR payment_method IN ('CASH','CARD','UPI','INSURANCE','BANK_TRANSFER')),
    CONSTRAINT chk_inv_status  CHECK (payment_status IN ('PAID','PENDING','PARTIALLY_PAID','CANCELLED'))
);
CREATE INDEX IF NOT EXISTS idx_inv_patient ON invoices (patient_id);
CREATE INDEX IF NOT EXISTS idx_inv_status  ON invoices (payment_status);
CREATE INDEX IF NOT EXISTS idx_inv_appt    ON invoices (appointment_id);

-- 8) invoice_items ----------------------------------------------------
CREATE TABLE IF NOT EXISTS invoice_items (
    id           BIGSERIAL      PRIMARY KEY,
    invoice_id   BIGINT         NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
    description  VARCHAR(200)   NOT NULL,
    quantity     INTEGER        NOT NULL DEFAULT 1,
    unit_price   NUMERIC(10,2)  NOT NULL,
    CONSTRAINT chk_item_qty   CHECK (quantity > 0),
    CONSTRAINT chk_item_price CHECK (unit_price >= 0)
);
CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items (invoice_id);
