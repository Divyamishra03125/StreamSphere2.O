package com.streamsphere.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app.recovery")
public class RecoveryProperties {
    private long requestExpiryHours = 24;
    private long resetTokenExpiryMinutes = 15;
    private int maxAttempts = 5;
    private int rateLimitMinutes = 15;

    private String hmacSecret;
    private long requestExpirationMinutes = 24 * 60;
    private long resetTokenExpirationMinutes = 15;
    private int cooldownSeconds = 15;
    private int rateLimitPerHour = 5;
}
