package com.meditrack.validation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StrongPasswordValidatorTest {

    private final StrongPasswordValidator validator = new StrongPasswordValidator();

    // These are made-up strings used only to test the rules. They are not real credentials.
    @ParameterizedTest
    @ValueSource(strings = {"Abcdef1!", "Zz9#zzzzzz", "Sample#Pass9"})
    void acceptsPasswordsThatMeetEveryRule(String value) {
        assertTrue(validator.isValid(value, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Ab1!", "abcdefg1!", "ABCDEFG1!", "Abcdefgh!", "Abcdefgh1", "        "})
    void rejectsPasswordsThatBreakARule(String value) {
        assertFalse(validator.isValid(value, null));
    }

    @Test
    void nullIsLeftToNotBlank() {
        assertTrue(validator.isValid(null, null));
    }
}
