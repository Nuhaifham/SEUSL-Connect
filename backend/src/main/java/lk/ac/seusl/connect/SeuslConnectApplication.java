package lk.ac.seusl.connect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;

@SpringBootApplication(exclude = {SecurityAutoConfiguration.class})
public class SeuslConnectApplication {
    public static void main(String[] args) {
        SpringApplication.run(SeuslConnectApplication.class, args);
    }
}
