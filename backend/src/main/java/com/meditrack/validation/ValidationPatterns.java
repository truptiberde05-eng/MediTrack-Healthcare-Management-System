package com.meditrack.validation;

/** Regular expressions shared by the request DTOs. The frontend (Yup) uses the same rules. */
public final class ValidationPatterns {

    private ValidationPatterns() {
    }

    /** 10 to 15 digits with an optional leading +. */
    public static final String PHONE = "^\\+?[0-9]{10,15}$";

    public static final String PHONE_MESSAGE = "Enter a valid phone number (10-15 digits, optional leading +)";

    /** A, B, AB or O followed by + or -. */
    public static final String BLOOD_GROUP = "^(A|B|AB|O)[+-]$";

    public static final String BLOOD_GROUP_MESSAGE = "Blood group must be one of A+, A-, B+, B-, AB+, AB-, O+, O-";

    /** The three application roles. */
    public static final String ROLE = "^(ADMIN|DOCTOR|RECEPTIONIST)$";
}
