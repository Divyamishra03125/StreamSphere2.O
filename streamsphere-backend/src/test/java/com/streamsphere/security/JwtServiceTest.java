package com.streamsphere.security;

import com.streamsphere.config.JwtProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        JwtProperties props = new JwtProperties();
        props.setSecret("unit-test-jwt-signing-secret-must-exceed-256-bits-length");
        props.setAccessTokenExpirationMs(900_000L);
        props.setRefreshTokenExpirationMs(604_800_000L);
        jwtService = new JwtService(props);
    }

    @Test
    void generatesAndValidatesAccessToken() {
        String token = jwtService.generateAccessToken("viewer@streamsphere.local", "USER");
        assertThat(jwtService.extractSubject(token)).isEqualTo("viewer@streamsphere.local");

        UserDetails user = User.withUsername("viewer@streamsphere.local")
                .password("encoded")
                .roles("USER")
                .build();
        assertThat(jwtService.isTokenValid(token, user)).isTrue();
    }

    @Test
    void playbackTokenIsScopedToAssetId() {
        String token = jwtService.generatePlaybackToken(42L, "viewer@streamsphere.local");
        assertThat(jwtService.validatePlaybackToken(token, 42L)).isTrue();
        assertThat(jwtService.validatePlaybackToken(token, 99L)).isFalse();
        assertThat(jwtService.validatePlaybackToken("invalid.jwt.value", 42L)).isFalse();
    }

    @Test
    void hashesRefreshTokensDeterministically() {
        String h1 = jwtService.hashToken("opaque-refresh-token");
        String h2 = jwtService.hashToken("opaque-refresh-token");
        assertThat(h1).isEqualTo(h2).hasSize(64);
    }
}
