package lk.ac.seusl.connect.config;

import lk.ac.seusl.connect.model.User;
import lk.ac.seusl.connect.model.Event;
import lk.ac.seusl.connect.repository.UserRepository;
import lk.ac.seusl.connect.repository.EventRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() == 0) {
            String encryptedPassword = passwordEncoder.encode("password123");
            
            User student = new User(null, "student@seusl.ac.lk", encryptedPassword, "Nuha Mohamed", "SEU/IS/20/001", "FMC", "IS", "0771234567", null, "student", null, "NOT_UPLOADED", null);
            User welfare = new User(null, "welfare@seusl.ac.lk", encryptedPassword, "Welfare Officer", null, null, null, null, null, "welfare", null, "NOT_UPLOADED", null);
            User registrar = new User(null, "registrar@seusl.ac.lk", encryptedPassword, "University Registrar", null, null, null, null, null, "registrar", null, "NOT_UPLOADED", null);
            User vendor = new User(null, "vendor@seusl.ac.lk", encryptedPassword, "Campus Cafe Manager", null, null, null, null, null, "vendor", null, "NOT_UPLOADED", "rest-1");
            User admin = new User(null, "admin@seusl.ac.lk", encryptedPassword, "System Admin", null, null, null, null, null, "admin", null, "NOT_UPLOADED", null);
            
            userRepository.saveAll(Arrays.asList(student, welfare, registrar, vendor, admin));
        }

        if (eventRepository.count() == 0) {
            Event event1 = new Event(
                    null,
                    "SEUSL Hackathon 2026",
                    "A 24-hour coding challenge for all engineering and IT students to build solutions for campus challenges.",
                    "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&q=80&w=800",
                    "Oluvil",
                    LocalDate.now().plusDays(5),
                    "09:00 AM - 05:00 PM",
                    "Main Auditorium",
                    "Computer Society",
                    100,
                    new ArrayList<>(),
                    "REF-EV-HACK",
                    "SEUSL-CONNECT:EV:HACK:ACTIVE"
            );

            Event event2 = new Event(
                    null,
                    "Sammanthurai Science Fair",
                    "Showcasing innovative research projects and technological solutions by the faculty of Applied Sciences.",
                    "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=800",
                    "Sammanthurai",
                    LocalDate.now().plusDays(10),
                    "10:00 AM - 04:00 PM",
                    "Faculty Hall A",
                    "Science Union",
                    150,
                    new ArrayList<>(),
                    "REF-EV-FAIR",
                    "SEUSL-CONNECT:EV:FAIR:ACTIVE"
            );

            Event event3 = new Event(
                    null,
                    "Cricket Championship Finals",
                    "The annual inter-faculty cricket match showdown. Come and support your team!",
                    "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&q=80&w=800",
                    "Oluvil",
                    LocalDate.now().plusDays(2),
                    "02:00 PM - 06:00 PM",
                    "Campus Grounds",
                    "Sports Club",
                    500,
                    new ArrayList<>(),
                    "REF-EV-CRIC",
                    "SEUSL-CONNECT:EV:CRIC:ACTIVE"
            );

            eventRepository.saveAll(Arrays.asList(event1, event2, event3));
        }
    }
}
