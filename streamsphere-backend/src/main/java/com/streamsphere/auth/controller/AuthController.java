package com.streamsphere.auth.controller;

import com.streamsphere.auth.dto.*;
import com.streamsphere.auth.service.AuthService;
import com.streamsphere.auth.service.PasswordRecoveryService;
import com.streamsphere.config.JwtProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "JWT login, admin login, registration, refresh rotation, and security-question password recovery")
public class AuthController {

    private static final String REFRESH_COOKIE = "ss_refresh_token";
    private static final String RECOVERY_SESSION_COOKIE = "ss_recovery_session";

    private final AuthService authService;
    private final PasswordRecoveryService passwordRecoveryService;
    private final JwtProperties jwtProperties;
    private final Set<String> allowedOrigins;

    public AuthController(
            AuthService authService,
            PasswordRecoveryService passwordRecoveryService,
            JwtProperties jwtProperties,
            @Value("${app.cors.allowed-origins:http://localhost:5173}") String allowedOriginsRaw
    ) {
        this.authService = authService;
        this.passwordRecoveryService = passwordRecoveryService;
        this.jwtProperties = jwtProperties;
        this.allowedOrigins = Arrays.stream(allowedOriginsRaw.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toSet());
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new USER account with two security questions")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        AuthService.IssuedSession session = authService.register(request);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, session.rawRefreshToken(),
                Duration.ofMillis(jwtProperties.getRefreshTokenExpirationMs()));
        return ResponseEntity.status(HttpStatus.CREATED).body(session.response());
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        AuthService.IssuedSession session = authService.login(request);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, session.rawRefreshToken(),
                Duration.ofMillis(jwtProperties.getRefreshTokenExpirationMs()));
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/admin/login")
    @Operation(summary = "Authenticate an administrator account for Admin Studio")
    public ResponseEntity<AuthResponse> adminLogin(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        AuthService.IssuedSession session = authService.adminLogin(request);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, session.rawRefreshToken(),
                Duration.ofMillis(jwtProperties.getRefreshTokenExpirationMs()));
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token and issue a new short-lived access token")
    public ResponseEntity<AuthResponse> refresh(
            @RequestBody(required = false) RefreshRequest body,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        String rawToken = resolveCookieOrFallback(body != null ? body.refreshToken() : null, servletRequest, REFRESH_COOKIE);
        AuthService.IssuedSession session = authService.refresh(rawToken);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, session.rawRefreshToken(),
                Duration.ofMillis(jwtProperties.getRefreshTokenExpirationMs()));
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke active refresh token and clear refresh cookie")
    public ResponseEntity<Map<String, String>> logout(
            @RequestBody(required = false) RefreshRequest body,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        String rawToken = resolveCookieOrFallback(body != null ? body.refreshToken() : null, servletRequest, REFRESH_COOKIE);
        authService.logout(rawToken);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, "", Duration.ZERO);
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    @PostMapping({"/forgot-password", "/forgot-password/request-recovery"})
    @Operation(summary = "Verify two security questions and create PENDING request or resume active request")
    public ResponseEntity<RecoveryRequestSubmittedResponse> requestRecovery(
            @Valid @RequestBody RecoveryRequestSubmitDto request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        RecoveryRequestSubmittedResponse resp =
                passwordRecoveryService.submitRecoveryRequest(request, servletRequest.getRemoteAddr());
        setCookie(servletRequest, servletResponse, RECOVERY_SESSION_COOKIE, resp.sessionToken(),
                computeRecoveryCookieDuration(resp.expiresAt()));
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/recovery/resume")
    @Operation(summary = "Verify email and two security answers to locate existing request and restore recovery session")
    public ResponseEntity<RecoveryRequestSubmittedResponse> resumeRecovery(
            @Valid @RequestBody RecoveryRequestSubmitDto request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        RecoveryRequestSubmittedResponse resp =
                passwordRecoveryService.resumeRecoveryRequest(request, servletRequest.getRemoteAddr());
        setCookie(servletRequest, servletResponse, RECOVERY_SESSION_COOKIE, resp.sessionToken(),
                computeRecoveryCookieDuration(resp.expiresAt()));
        return ResponseEntity.ok(resp);
    }

    @GetMapping({"/recovery/status", "/forgot-password/session-status"})
    @Operation(summary = "Check persistent recovery request status using HttpOnly recovery session cookie")
    public ResponseEntity<RecoveryStatusResponse> getRecoveryStatusFromCookie(HttpServletRequest servletRequest) {
        String token = resolveCookieOrFallback(null, servletRequest, RECOVERY_SESSION_COOKIE);
        return ResponseEntity.ok(passwordRecoveryService.pollRecoveryStatus(null, token));
    }

    @PostMapping({"/recovery/status", "/forgot-password/session-status"})
    @Operation(summary = "Check recovery request status for verified session credential")
    public ResponseEntity<RecoveryStatusResponse> pollRecoveryStatus(
            @RequestBody(required = false) RecoveryStatusQueryDto request,
            HttpServletRequest servletRequest
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        Long requestId = request != null ? request.requestId() : null;
        String token = resolveCookieOrFallback(
                request != null ? request.sessionToken() : null, servletRequest, RECOVERY_SESSION_COOKIE);
        return ResponseEntity.ok(passwordRecoveryService.pollRecoveryStatus(requestId, token));
    }

    @PostMapping("/recovery/reset-token")
    @Operation(summary = "Issue short-lived single-use reset credential for an APPROVED recovery session")
    public ResponseEntity<RecoveryResetTokenResponse> issueResetToken(
            @RequestBody(required = false) RecoveryStatusQueryDto request,
            HttpServletRequest servletRequest
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        Long requestId = request != null ? request.requestId() : null;
        String token = resolveCookieOrFallback(
                request != null ? request.sessionToken() : null, servletRequest, RECOVERY_SESSION_COOKIE);
        return ResponseEntity.ok(passwordRecoveryService.issueResetToken(requestId, token));
    }

    @PostMapping({"/recovery/cancel", "/forgot-password/cancel"})
    @Operation(summary = "Cancel active PENDING or APPROVED recovery request for verified session")
    public ResponseEntity<RecoveryStatusResponse> cancelRecoveryRequest(
            @RequestBody(required = false) RecoveryStatusQueryDto request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        Long requestId = request != null ? request.requestId() : null;
        String token = resolveCookieOrFallback(
                request != null ? request.sessionToken() : null, servletRequest, RECOVERY_SESSION_COOKIE);
        RecoveryStatusResponse res = passwordRecoveryService.cancelRecoveryRequest(requestId, token);
        setCookie(servletRequest, servletResponse, RECOVERY_SESSION_COOKIE, "", Duration.ZERO);
        return ResponseEntity.ok(res);
    }

    @PostMapping({"/reset-password", "/forgot-password/reset"})
    @Operation(summary = "Validate reset credential + verified session, update BCrypt password, and invalidate sessions")
    public ResponseEntity<RecoveryResetSuccessResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        enforceTrustedOriginIfPresent(servletRequest);
        String effectiveSession = resolveCookieOrFallback(request.sessionToken(), servletRequest, RECOVERY_SESSION_COOKIE);
        RecoveryResetSuccessResponse res = passwordRecoveryService.completePasswordReset(request, effectiveSession);
        setCookie(servletRequest, servletResponse, RECOVERY_SESSION_COOKIE, "", Duration.ZERO);
        setCookie(servletRequest, servletResponse, REFRESH_COOKIE, "", Duration.ZERO);
        return ResponseEntity.ok(res);
    }

    private void enforceTrustedOriginIfPresent(HttpServletRequest request) {
        String origin = request.getHeader("Origin");
        if (origin != null && !origin.isBlank() && !allowedOrigins.contains(origin.trim())) {
            throw new AccessDeniedException("Cross-origin request rejected.");
        }
    }

    private Duration computeRecoveryCookieDuration(Instant expiresAt) {
        if (expiresAt == null) {
            return Duration.ofMinutes(15);
        }
        long remainingSeconds = Duration.between(Instant.now(), expiresAt).getSeconds();
        if (remainingSeconds <= 0) {
            return Duration.ofMinutes(15);
        }
        return Duration.ofSeconds(remainingSeconds);
    }

    private String resolveCookieOrFallback(String bodyToken, HttpServletRequest request, String cookieName) {
        if (bodyToken != null && !bodyToken.isBlank()) {
            return bodyToken;
        }
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (cookieName.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }

    private void setCookie(
            HttpServletRequest request,
            HttpServletResponse response,
            String name,
            String tokenValue,
            Duration maxAge
    ) {
        ResponseCookie cookie = ResponseCookie.from(name, tokenValue)
                .httpOnly(true)
                .secure(request.isSecure())
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
