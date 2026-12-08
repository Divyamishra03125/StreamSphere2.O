package com.streamsphere.auth.service;

import com.streamsphere.auth.dto.AuthResponse;
import com.streamsphere.auth.dto.LoginRequest;
import com.streamsphere.auth.dto.RegisterRequest;
import com.streamsphere.auth.entity.RefreshToken;
import com.streamsphere.auth.repository.RefreshTokenRepository;
import com.streamsphere.config.JwtProperties;
import com.streamsphere.exception.DuplicateResourceException;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.security.JwtService;
import com.streamsphere.user.dto.UserDto;
import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final SecurityQuestionService securityQuestionService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;

    public record IssuedSession(AuthResponse response, String rawRefreshToken) {}

    @Transactional
    public IssuedSession register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists.");
        }

        User user = User.builder()
                .fullName(request.fullName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(Role.USER) // Never allow client self-assignment of ADMIN
                .enabled(true)
                .preferredLanguages("Hindi,English")
                .preferredGenres("Drama,Thriller")
                .build();

        user = userRepository.save(user);
        user = securityQuestionService.configureOnRegistration(user, request.securityQuestions());
        return issueSession(user);
    }

    @Transactional
    public IssuedSession login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new InvalidRequestException("Invalid credentials."));
        return issueSession(user);
    }

    @Transactional
    public IssuedSession adminLogin(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new InvalidRequestException("Invalid credentials."));
        if (user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Administrator privileges are required for Admin Portal sign-in.");
        }
        return issueSession(user);
    }

    @Transactional
    public IssuedSession refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidRequestException("Refresh token is missing.");
        }
        String hash = jwtService.hashToken(rawRefreshToken.trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new InvalidRequestException("Invalid refresh token."));

        if (existing.isRevoked()) {
            refreshTokenRepository.revokeAllActiveByUserId(existing.getUser().getId(), Instant.now());
            log.warn("Refresh token reuse detected for userId={}", existing.getUser().getId());
            throw new InvalidRequestException("Refresh token has already been revoked.");
        }

        if (existing.isExpired()) {
            existing.setRevokedAt(Instant.now());
            refreshTokenRepository.save(existing);
            throw new InvalidRequestException("Refresh token has expired.");
        }

        if (!existing.getUser().isEnabled()) {
            throw new InvalidRequestException("Account is disabled.");
        }

        existing.setRevokedAt(Instant.now());
        refreshTokenRepository.save(existing);
        return issueSession(existing.getUser());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        String hash = jwtService.hashToken(rawRefreshToken.trim());
        refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
            if (!token.isRevoked()) {
                token.setRevokedAt(Instant.now());
                refreshTokenRepository.save(token);
            }
        });
    }

    private IssuedSession issueSession(User user) {
        String accessToken = jwtService.generateAccessToken(user.getEmail(), user.getRole().name(), user.getTokenVersion());
        String rawRefresh = generateSecureRefreshToken();
        RefreshToken refreshEntity = RefreshToken.builder()
                .user(user)
                .tokenHash(jwtService.hashToken(rawRefresh))
                .expiresAt(Instant.now().plusMillis(jwtProperties.getRefreshTokenExpirationMs()))
                .build();
        refreshTokenRepository.save(refreshEntity);

        AuthResponse response = new AuthResponse(
                accessToken,
                accessToken,
                "Bearer",
                jwtProperties.getAccessTokenExpirationMs() / 1000L,
                UserDto.from(user)
        );
        return new IssuedSession(response, rawRefresh);
    }

    private String generateSecureRefreshToken() {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
