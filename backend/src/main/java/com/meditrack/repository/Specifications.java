package com.meditrack.repository;

import com.meditrack.entity.Appointment;
import com.meditrack.entity.Doctor;
import com.meditrack.entity.Encounter;
import com.meditrack.entity.Enums.AppointmentStatus;
import com.meditrack.entity.Enums.DoctorStatus;
import com.meditrack.entity.Enums.Gender;
import com.meditrack.entity.Enums.PatientStatus;
import com.meditrack.entity.Enums.PaymentStatus;
import com.meditrack.entity.Invoice;
import com.meditrack.entity.Patient;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Dynamic search/filter rules. Each method returns a {@link Specification}: a reusable piece of a
 * SQL WHERE clause. A filter is added only when the caller actually supplied a value, which avoids
 * the "null parameter" problems that hand-written JPQL has with PostgreSQL.
 */
public final class Specifications {

    private Specifications() {
    }

    private static <T> Specification<T> all() {
        return (root, query, cb) -> cb.conjunction();
    }

    /** Case-insensitive "contains" with LIKE wildcards escaped. */
    private static Predicate contains(CriteriaBuilder cb, Expression<String> expression, String term) {
        String escaped = term.toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return cb.like(cb.lower(expression), "%" + escaped + "%", '\\');
    }

    /** Turns "PAT-0007", "pat7" or "7" into 7. Returns null when the text is not an id. */
    static Long parseCode(String term, String prefix) {
        Matcher m = Pattern.compile("^(?:" + prefix + "-?)?0*(\\d{1,18})$", Pattern.CASE_INSENSITIVE).matcher(term.trim());
        return m.matches() ? Long.valueOf(m.group(1)) : null;
    }

    // ------------------------------------------------------------------ patients

    public static Specification<Patient> patients(String q, PatientStatus status, Gender gender) {
        Specification<Patient> spec = all();
        if (StringUtils.hasText(q)) {
            String term = q.trim();
            spec = spec.and((root, query, cb) -> {
                List<Predicate> any = new ArrayList<>();
                any.add(contains(cb, root.<String>get("firstName"), term));
                any.add(contains(cb, root.<String>get("lastName"), term));
                any.add(contains(cb, cb.concat(cb.concat(root.<String>get("firstName"), " "), root.<String>get("lastName")), term));
                any.add(contains(cb, root.<String>get("email"), term));
                any.add(contains(cb, root.<String>get("phone"), term));
                Long id = parseCode(term, "PAT");
                if (id != null) {
                    any.add(cb.equal(root.get("id"), id));
                }
                return cb.or(any.toArray(new Predicate[0]));
            });
        }
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (gender != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("gender"), gender));
        }
        return spec;
    }

    /** Patients that have at least one appointment or encounter with the given doctor ("assigned patients"). */
    public static Specification<Patient> patientsAssignedTo(Long doctorId) {
        return (root, query, cb) -> {
            Subquery<Long> appointments = query.subquery(Long.class);
            Root<Appointment> a = appointments.from(Appointment.class);
            appointments.select(a.<Long>get("id")).where(
                    cb.equal(a.get("patient").get("id"), root.get("id")),
                    cb.equal(a.get("doctor").get("id"), doctorId));

            Subquery<Long> encounters = query.subquery(Long.class);
            Root<Encounter> e = encounters.from(Encounter.class);
            encounters.select(e.<Long>get("id")).where(
                    cb.equal(e.get("patient").get("id"), root.get("id")),
                    cb.equal(e.get("doctor").get("id"), doctorId));

            return cb.or(cb.exists(appointments), cb.exists(encounters));
        };
    }

    public static Specification<Patient> patientIdIs(Long id) {
        return (root, query, cb) -> cb.equal(root.get("id"), id);
    }

    // ------------------------------------------------------------------- doctors

    public static Specification<Doctor> doctors(String q, DoctorStatus status) {
        Specification<Doctor> spec = all();
        if (StringUtils.hasText(q)) {
            String term = q.trim();
            spec = spec.and((root, query, cb) -> {
                List<Predicate> any = new ArrayList<>();
                any.add(contains(cb, root.<String>get("fullName"), term));
                any.add(contains(cb, root.<String>get("email"), term));
                any.add(contains(cb, root.<String>get("specialization"), term));
                Long id = parseCode(term, "DOC");
                if (id != null) {
                    any.add(cb.equal(root.get("id"), id));
                }
                return cb.or(any.toArray(new Predicate[0]));
            });
        }
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        return spec;
    }

    // ------------------------------------------------------------- appointments

    public static Specification<Appointment> appointments(String q, Long doctorId, Long patientId,
                                                          AppointmentStatus status, LocalDate date,
                                                          LocalDate from, LocalDate to) {
        Specification<Appointment> spec = all();
        if (StringUtils.hasText(q)) {
            String term = q.trim();
            spec = spec.and((root, query, cb) -> {
                Join<Appointment, Patient> patient = root.join("patient");
                Join<Appointment, Doctor> doctor = root.join("doctor");
                List<Predicate> any = new ArrayList<>();
                any.add(contains(cb, patient.<String>get("firstName"), term));
                any.add(contains(cb, patient.<String>get("lastName"), term));
                any.add(contains(cb, cb.concat(cb.concat(patient.<String>get("firstName"), " "), patient.<String>get("lastName")), term));
                any.add(contains(cb, doctor.<String>get("fullName"), term));
                any.add(contains(cb, root.<String>get("reason"), term));
                return cb.or(any.toArray(new Predicate[0]));
            });
        }
        if (doctorId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("doctor").get("id"), doctorId));
        }
        if (patientId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("patient").get("id"), patientId));
        }
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (date != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("appointmentDate"), date));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.<LocalDate>get("appointmentDate"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.<LocalDate>get("appointmentDate"), to));
        }
        return spec;
    }

    // --------------------------------------------------------------- encounters

    public static Specification<Encounter> encounters(String q, Long doctorId, Long patientId,
                                                      LocalDate from, LocalDate to) {
        Specification<Encounter> spec = all();
        if (StringUtils.hasText(q)) {
            String term = q.trim();
            spec = spec.and((root, query, cb) -> {
                Join<Encounter, Patient> patient = root.join("patient");
                List<Predicate> any = new ArrayList<>();
                any.add(contains(cb, patient.<String>get("firstName"), term));
                any.add(contains(cb, patient.<String>get("lastName"), term));
                any.add(contains(cb, cb.concat(cb.concat(patient.<String>get("firstName"), " "), patient.<String>get("lastName")), term));
                any.add(contains(cb, root.<String>get("chiefComplaint"), term));
                any.add(contains(cb, root.<String>get("diagnosis"), term));
                return cb.or(any.toArray(new Predicate[0]));
            });
        }
        if (doctorId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("doctor").get("id"), doctorId));
        }
        if (patientId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("patient").get("id"), patientId));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.<LocalDate>get("encounterDate"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.<LocalDate>get("encounterDate"), to));
        }
        return spec;
    }

    // ----------------------------------------------------------------- invoices

    public static Specification<Invoice> invoices(String q, Long patientId, PaymentStatus status,
                                                  LocalDate from, LocalDate to) {
        Specification<Invoice> spec = all();
        if (StringUtils.hasText(q)) {
            String term = q.trim();
            spec = spec.and((root, query, cb) -> {
                Join<Invoice, Patient> patient = root.join("patient");
                List<Predicate> any = new ArrayList<>();
                any.add(contains(cb, patient.<String>get("firstName"), term));
                any.add(contains(cb, patient.<String>get("lastName"), term));
                any.add(contains(cb, cb.concat(cb.concat(patient.<String>get("firstName"), " "), patient.<String>get("lastName")), term));
                Long id = parseCode(term, "INV");
                if (id != null) {
                    any.add(cb.equal(root.get("id"), id));
                }
                return cb.or(any.toArray(new Predicate[0]));
            });
        }
        if (patientId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("patient").get("id"), patientId));
        }
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("paymentStatus"), status));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.<LocalDate>get("invoiceDate"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.<LocalDate>get("invoiceDate"), to));
        }
        return spec;
    }

    /** Invoices linked to one of the given doctor's appointments (what a doctor is allowed to see). */
    public static Specification<Invoice> invoicesOfDoctor(Long doctorId) {
        return (root, query, cb) -> {
            Join<Invoice, Appointment> appointment = root.join("appointment");
            return cb.equal(appointment.get("doctor").get("id"), doctorId);
        };
    }
}
