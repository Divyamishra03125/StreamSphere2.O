package com.streamsphere.config;

import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class AdminBootstrapInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.initial-password:}")
    private String adminInitialPassword;

    @Value("${app.admin.full-name:StreamSphere Administrator}")
    private String adminFullName;

    @Override
    public void run(String... args) {
        if (adminEmail == null || adminEmail.isBlank() || adminInitialPassword == null || adminInitialPassword.isBlank()) {
            return;
        }
        String normalized = adminEmail.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        User admin = User.builder()
                .fullName(adminFullName)
                .email(normalized)
                .passwordHash(passwordEncoder.encode(adminInitialPassword))
                .role(Role.ADMIN)
                .enabled(true)
                .build();
        userRepository.save(admin);
        log.info("Initialized administrator account from environment configuration for {}", normalized);
    }
}
