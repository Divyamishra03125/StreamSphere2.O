package com.streamsphere.auth;

import com.streamsphere.admin.repository.AdminAuditLogRepository;
import com.streamsphere.audit.SecurityAuditService;
import com.streamsphere.auth.dto.*;
import com.streamsphere.auth.entity.PasswordRecoveryRequest;
import com.streamsphere.auth.entity.PasswordResetToken;
import com.streamsphere.auth.entity.RecoverySession;
import com.streamsphere.auth.repository.PasswordRecoveryRequestRepository;
import com.streamsphere.auth.repository.PasswordResetTokenRepository;
import com.streamsphere.auth.repository.RecoverySessionRepository;
import com.streamsphere.auth.repository.RefreshTokenRepository;
import com.streamsphere.auth.service.PasswordRecoveryService;
import com.streamsphere.auth.service.SecurityQuestionService;
import com.streamsphere.config.JwtProperties;
import com.streamsphere.config.RecoveryProperties;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.RateLimitExceededException;
import com.streamsphere.security.JwtService;
import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordRecoveryServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordRecoveryRequestRepository recoveryRequestRepository;
    @Mock private RecoverySessionRepository recoverySessionRepository;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private AdminAuditLogRepository adminAuditLogRepository;
    @Mock private SecurityAuditService securityAuditService;
    @Mock private SecurityQuestionService securityQuestionService;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private RecoveryProperties recoveryProperties;
    private PasswordRecoveryService service;

    private final List<SecurityQuestionAnswerInput> validAnswers = List.of(
            new SecurityQuestionAnswerInput(1L, "Moti"),
            new SecurityQuestionAnswerInput(2L, "Oakridge")
    );

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        JwtProperties jwtProps = new JwtProperties();
        jwtProps.setSecret("unit-test-jwt-signing-secret-must-exceed-256-bits-length");
        jwtService = new JwtService(jwtProps);

        recoveryProperties = new RecoveryProperties();
        recoveryProperties.setRequestExpiryHours(24);
        recoveryProperties.setResetTokenExpiryMinutes(15);
        recoveryProperties.setMaxAttempts(5);
        recoveryProperties.setRateLimitMinutes(15);

        service = new PasswordRecoveryService(
                userRepository,
                recoveryRequestRepository,
                recoverySessionRepository,
                passwordResetTokenRepository,
                refreshTokenRepository,
                adminAuditLogRepository,
                securityAuditService,
                securityQuestionService,
                passwordEncoder,
                jwtService,
                recoveryProperties
        );
    }

    @Test
    void submitEnforcesGenericFailureAndFiveAttemptsRateLimit() {
        when(userRepository.findByEmailIgnoreCase("missing@example.com")).thenReturn(Optional.empty());

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.submitRecoveryRequest(
                    new RecoveryRequestSubmitDto("missing@example.com", validAnswers), "127.0.0.1"))
                    .isInstanceOf(InvalidRequestException.class)
                    .hasMessage("Unable to verify your email and security question answers. Please check your details and try again.");
        }

        assertThatThrownBy(() -> service.submitRecoveryRequest(
                new RecoveryRequestSubmitDto("missing@example.com", validAnswers), "127.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void fullApprovalAndResetWorkflowInvalidatesSessionsAndDoesNotIssueRecoveryCode() {
        User user = User.builder().id(22L).email("member@example.com").fullName("Member")
                .passwordHash(passwordEncoder.encode("OldSecret1!")).role(Role.USER).enabled(true)
                .securityQuestionsConfigured(true).securityQuestionsVersion(1).tokenVersion(1).build();
        User admin = User.builder().id(99L).email("admin@example.com").fullName("Admin")
                .passwordHash("hash").role(Role.ADMIN).enabled(true).build();

        when(userRepository.findByEmailIgnoreCase("member@example.com")).thenReturn(Optional.of(user));
        when(securityQuestionService.verifyUserSecurityAnswers(user, validAnswers)).thenReturn(true);
        when(recoveryRequestRepository.findOpenRequestsByUserId(22L)).thenReturn(List.of());
        when(recoveryRequestRepository.save(any(PasswordRecoveryRequest.class))).thenAnswer(inv -> {
            PasswordRecoveryRequest r = inv.getArgument(0);
            if (r.getId() == null) r.setId(501L);
            return r;
        });
        when(recoverySessionRepository.save(any(RecoverySession.class))).thenAnswer(inv -> inv.getArgument(0));

        RecoveryRequestSubmittedResponse submitted = service.submitRecoveryRequest(
                new RecoveryRequestSubmitDto("member@example.com", validAnswers), "10.0.0.5");

        assertThat(submitted.accepted()).isTrue();
        assertThat(submitted.requestId()).isEqualTo(501L);
        assertThat(submitted.sessionToken()).isNotBlank();
        assertThat(submitted.status()).isEqualTo("PENDING");
        assertThat(submitted.expiresAt()).isAfter(Instant.now().plus(23, ChronoUnit.HOURS));

        ArgumentCaptor<PasswordRecoveryRequest> reqCaptor = ArgumentCaptor.forClass(PasswordRecoveryRequest.class);
        verify(recoveryRequestRepository).save(reqCaptor.capture());
        PasswordRecoveryRequest persistedReq = reqCaptor.getValue();
        assertThat(persistedReq.getVerificationStatus())
                .isEqualTo(PasswordRecoveryRequest.VerificationStatus.SECURITY_QUESTIONS_VERIFIED);

        ArgumentCaptor<RecoverySession> sessCaptor = ArgumentCaptor.forClass(RecoverySession.class);
        verify(recoverySessionRepository).save(sessCaptor.capture());
        RecoverySession persistedSession = sessCaptor.getValue();

        when(recoverySessionRepository.findBySessionTokenHashWithRequest(jwtService.hashToken(submitted.sessionToken())))
                .thenReturn(Optional.of(persistedSession));
        when(recoverySessionRepository.findBySessionTokenHashWithRequest(jwtService.hashToken("wrong-session")))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.pollRecoveryStatus(new RecoveryStatusQueryDto(501L, "wrong-session")))
                .isInstanceOf(InvalidRequestException.class);

        when(userRepository.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(admin));
        when(recoveryRequestRepository.findByIdWithUser(501L)).thenReturn(Optional.of(persistedReq));
        service.approveRecoveryRequest(501L, "admin@example.com");
        assertThat(persistedReq.getAdminStatus()).isEqualTo(PasswordRecoveryRequest.AdminStatus.APPROVED);

        RecoveryStatusResponse approvedStatus = service.pollRecoveryStatus(
                new RecoveryStatusQueryDto(501L, submitted.sessionToken()));
        assertThat(approvedStatus.status()).isEqualTo("APPROVED");
        assertThat(approvedStatus.message()).isEqualTo("You can now reset your password.");

        when(passwordResetTokenRepository.save(any(PasswordResetToken.class))).thenAnswer(inv -> inv.getArgument(0));
        RecoveryResetTokenResponse tokenRes = service.issueResetToken(501L, submitted.sessionToken());
        assertThat(tokenRes.resetToken()).isNotBlank();

        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(passwordResetTokenRepository).save(tokenCaptor.capture());
        PasswordResetToken persistedToken = tokenCaptor.getValue();

        when(passwordResetTokenRepository.findByTokenHashWithRequest(jwtService.hashToken(tokenRes.resetToken())))
                .thenReturn(Optional.of(persistedToken));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        RecoveryResetSuccessResponse resetRes = service.completePasswordReset(new ResetPasswordRequest(
                501L, submitted.sessionToken(), tokenRes.resetToken(), "BrandNewPass9!", "BrandNewPass9!"));

        assertThat(resetRes.message()).contains("Password reset completed");
        assertThat(passwordEncoder.matches("BrandNewPass9!", user.getPasswordHash())).isTrue();
        assertThat(user.getTokenVersion()).isEqualTo(2);
        assertThat(persistedReq.getAdminStatus()).isEqualTo(PasswordRecoveryRequest.AdminStatus.COMPLETED);
        assertThat(persistedToken.getUsedAt()).isNotNull();
        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(22L), any(Instant.class));
        verify(recoverySessionRepository).revokeAllByRecoveryRequestId(eq(501L), any(Instant.class));

        // Reusing token fails
        assertThatThrownBy(() -> service.completePasswordReset(new ResetPasswordRequest(
                501L, submitted.sessionToken(), tokenRes.resetToken(), "Another9!", "Another9!")))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void expiredPendingRequestTransitionsToExpiredOnPoll() {
        User user = User.builder().id(33L).email("exp@example.com").fullName("Exp")
                .passwordHash("hash").role(Role.USER).enabled(true).securityQuestionsConfigured(true).build();
        String sessionSecret = "known-session-secret";
        PasswordRecoveryRequest req = PasswordRecoveryRequest.builder()
                .id(777L)
                .user(user)
                .email("exp@example.com")
                .sessionSecretHash(jwtService.hashToken(sessionSecret))
                .verificationStatus(PasswordRecoveryRequest.VerificationStatus.SECURITY_QUESTIONS_VERIFIED)
                .adminStatus(PasswordRecoveryRequest.AdminStatus.PENDING)
                .expiresAt(Instant.now().minus(5, ChronoUnit.MINUTES))
                .build();
        RecoverySession session = RecoverySession.builder()
                .id(12L)
                .recoveryRequest(req)
                .sessionTokenHash(jwtService.hashToken(sessionSecret))
                .expiresAt(Instant.now().plus(15, ChronoUnit.MINUTES))
                .build();

        when(recoverySessionRepository.findBySessionTokenHashWithRequest(jwtService.hashToken(sessionSecret)))
                .thenReturn(Optional.of(session));
        when(recoveryRequestRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        RecoveryStatusResponse res = service.pollRecoveryStatus(new RecoveryStatusQueryDto(777L, sessionSecret));
        assertThat(res.status()).isEqualTo("EXPIRED");
        assertThat(res.message()).isEqualTo("Please submit a new request.");
    }
}
