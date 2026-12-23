package com.meditrack.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    // A throw-away value for tests only (not used anywhere else).
    private static final String TEST_KEY = "unit-test-only-key-0123456789-abcdefghij";

    private final JwtService service = new JwtService(TEST_KEY, 5);

    @Test
    void tokenRoundTripKeepsTheEmail() {
        String token = service.generateToken("someone@example.com", "DOCTOR");
        assertTrue(service.isTokenValid(token));
        assertEquals("someone@example.com", service.extractEmail(token));
    }

    @Test
    void garbageAndTamperedTokensAreRejected() {
        String token = service.generateToken("someone@example.com", "ADMIN");
        assertFalse(service.isTokenValid("not-a-jwt"));
        assertFalse(service.isTokenValid(token + "x"));
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        JwtService other = new JwtService("another-test-only-key-9876543210-zyxwvutsrq", 5);
        assertFalse(service.isTokenValid(other.generateToken("a@b.co", "ADMIN")));
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService shortLived = new JwtService(TEST_KEY, -1);
        assertFalse(service.isTokenValid(shortLived.generateToken("a@b.co", "ADMIN")));
    }

    @Test
    void reportsExpirationInSeconds() {
        assertEquals(300, service.getExpirationSeconds());
    }

    @Test
    void refusesToStartWithoutAUsableSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtService("", 5));
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", 5));
        assertThrows(IllegalStateException.class, () -> new JwtService(null, 5));
    }
}
