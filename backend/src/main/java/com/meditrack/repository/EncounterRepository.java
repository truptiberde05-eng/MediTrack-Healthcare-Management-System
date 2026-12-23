package com.meditrack.repository;

import com.meditrack.entity.Encounter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface EncounterRepository extends JpaRepository<Encounter, Long>, JpaSpecificationExecutor<Encounter> {

    List<Encounter> findByPatientIdOrderByEncounterDateDescIdDesc(Long patientId);

    boolean existsByPatientId(Long patientId);

    boolean existsByDoctorId(Long doctorId);
}
