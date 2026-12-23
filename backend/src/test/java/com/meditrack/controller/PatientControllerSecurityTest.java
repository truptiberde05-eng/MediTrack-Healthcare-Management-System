package com.meditrack.controller;

import com.meditrack.config.SecurityConfig;
import com.meditrack.dto.PageResponse;
import com.meditrack.dto.PatientDtos.PatientDto;
import com.meditrack.exception.GlobalExceptionHandler;
import com.meditrack.security.CustomUserDetailsService;
import com.meditrack.security.JwtAuthenticationFilter;
import com.meditrack.security.JwtService;
import com.meditrack.security.SecurityErrorHandlers;
import com.meditrack.service.PatientService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Checks that the real security rules protect the patient endpoints (401 without login, 403 for the
 * wrong role) and that validation errors come back as clean JSON. The service is mocked.
 */
@WebMvcTest(PatientController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, SecurityErrorHandlers.RestAuthenticationEntryPoint.class,
        SecurityErrorHandlers.RestAccessDeniedHandler.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class PatientControllerSecurityTest {

    @Autowired MockMvc mockMvc;
    @MockitoBean PatientService patientService;
    @MockitoBean JwtService jwtService;
    @MockitoBean CustomUserDetailsService userDetailsService;

    private static final String VALID_PATIENT = """
            {"firstName":"Aarav","lastName":"Sharma","dateOfBirth":"1990-04-12","gender":"MALE",
             "phone":"9000000001","email":"aarav@example.com","bloodGroup":"A+","address":"12 Lake View Road",
             "emergencyContactName":"Neha Sharma","emergencyContactPhone":"9000000201","status":"ACTIVE"}
            """;

    @Test
    void anonymousUsersGet401AsJson() throws Exception {
        mockMvc.perform(get("/api/patients"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @WithMockUser(roles = "RECEPTIONIST")
    void receptionistCanListPatients() throws Exception {
        when(patientService.search(any(), any(), any(), any())).thenReturn(new PageResponse<PatientDto>(List.of(), 0, 10, 0, 0));
        mockMvc.perform(get("/api/patients")).andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "DOCTOR")
    void doctorCannotRegisterPatients() throws Exception {
        mockMvc.perform(post("/api/patients").contentType(MediaType.APPLICATION_JSON).content(VALID_PATIENT))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You do not have permission to perform this action"));
        verify(patientService, never()).create(any());
    }

    @Test
    @WithMockUser(roles = "RECEPTIONIST")
    void receptionistCannotDeletePatients() throws Exception {
        mockMvc.perform(delete("/api/patients/1")).andExpect(status().isForbidden());
        verify(patientService, never()).delete(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanDeletePatients() throws Exception {
        mockMvc.perform(delete("/api/patients/1")).andExpect(status().isNoContent());
        verify(patientService).delete(1L);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void invalidBodyReturns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/patients").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.firstName").value("First name is required"))
                .andExpect(jsonPath("$.fieldErrors.email").value("Email is required"));
    }
}
