package com.meditrack;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Entry point of the MediTrack backend. Run this class (or `mvn spring-boot:run`) to start the API. */
@SpringBootApplication
public class MediTrackApplication {

    public static void main(String[] args) {
        SpringApplication.run(MediTrackApplication.class, args);
    }
}
