package com.streamsphere.auth;

import com.streamsphere.admin.repository.AdminAuditLogRepository;
import com.streamsphere.audit.SecurityAuditService;
import com.streamsphere.auth.dto.SecurityQuestionAnswerInput;
import com.streamsphere.auth.dto.UpdateSecurityQuestionsRequest;
import com.streamsphere.auth.entity.PasswordRecoveryRequest;
import com.streamsphere.auth.entity.SecurityQuestion;
import com.streamsphere.auth.entity.UserSecurityAnswer;
import com.streamsphere.auth.repository.*;
import com.streamsphere.auth.service.SecurityQuestionService;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SecurityQuestionServiceTest {

    @Mock private SecurityQuestionRepository securityQuestionRepository;
    @Mock private UserSecurityAnswerRepository userSecurityAnswerRepository;
    @Mock private UserRepository userRepository;
    @Mock private PasswordRecoveryRequestRepository recoveryRequestRepository;
    @Mock private RecoverySessionRepository recoverySessionRepository;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private SecurityAuditService securityAuditService;
    @Mock private AdminAuditLogRepository adminAuditLogRepository;

    private PasswordEncoder passwordEncoder;
    private SecurityQuestionService service;

    private final SecurityQuestion q1 = SecurityQuestion.builder().id(1L).questionText("Q1").active(true).build();
    private final SecurityQuestion q2 = SecurityQuestion.builder().id(2L).questionText("Q2").active(true).build();
    private final SecurityQuestion q3 = SecurityQuestion.builder().id(3L).questionText("Q3").active(true).build();

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        service = new SecurityQuestionService(
                securityQuestionRepository,
                userSecurityAnswerRepository,
                userRepository,
                recoveryRequestRepository,
                recoverySessionRepository,
                passwordResetTokenRepository,
                passwordEncoder,
                securityAuditService,
                adminAuditLogRepository
        );
    }

    @Test
    void configureOnRegistrationRejectsDuplicateQuestionsAndHashesAnswersWithBcrypt() {
        User user = User.builder().id(10L).email("u10@example.com").fullName("U10")
                .passwordHash("hash").role(Role.USER).enabled(true).build();

        assertThatThrownBy(() -> service.configureOnRegistration(user, List.of(
                new SecurityQuestionAnswerInput(1L, "Ans1"),
                new SecurityQuestionAnswerInput(1L, "Ans2")
        ))).isInstanceOf(InvalidRequestException.class);

        when(securityQuestionRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(q1, q2, q3));
        when(userSecurityAnswerRepository.save(any(UserSecurityAnswer.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User updated = service.configureOnRegistration(user, List.of(
                new SecurityQuestionAnswerInput(1L, "  SecretPet#1 "),
                new SecurityQuestionAnswerInput(2L, "Oakridge School")
        ));

        assertThat(updated.isSecurityQuestionsConfigured()).isTrue();
        assertThat(updated.getSecurityQuestionsVersion()).isEqualTo(1);
        verify(userSecurityAnswerRepository, times(2)).save(argThat(ans ->
                ans.getAnswerHash().startsWith("$2") && !ans.getAnswerHash().contains("SecretPet#1")));
    }

    @Test
    void updateSecurityQuestionsRequiresCurrentPasswordAndCancelsActiveRequests() {
        User user = User.builder().id(11L).email("u11@example.com").fullName("U11")
                .passwordHash(passwordEncoder.encode("CorrectPass1!")).role(Role.USER).enabled(true)
                .securityQuestionsConfigured(true).securityQuestionsVersion(1).build();
        PasswordRecoveryRequest openReq = PasswordRecoveryRequest.builder()
                .id(77L).user(user).email("u11@example.com")
                .adminStatus(PasswordRecoveryRequest.AdminStatus.PENDING)
                .expiresAt(Instant.now().plusSeconds(3600)).build();

        when(userRepository.findByEmailIgnoreCase("u11@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.updateSecurityQuestions("u11@example.com",
                new UpdateSecurityQuestionsRequest("WrongPass!", List.of(
                        new SecurityQuestionAnswerInput(1L, "A1"),
                        new SecurityQuestionAnswerInput(2L, "A2")
                )))).isInstanceOf(InvalidRequestException.class);

        when(securityQuestionRepository.findByActiveTrueOrderByIdAsc()).thenReturn(List.of(q1, q2, q3));
        when(recoveryRequestRepository.findOpenRequestsByUserId(11L)).thenReturn(List.of(openReq));
        when(userSecurityAnswerRepository.save(any(UserSecurityAnswer.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userSecurityAnswerRepository.findByUserIdWithQuestion(11L)).thenReturn(List.of(
                UserSecurityAnswer.builder().user(user).question(q2).answerHash("h2").build(),
                UserSecurityAnswer.builder().user(user).question(q3).answerHash("h3").build()
        ));

        var status = service.updateSecurityQuestions("u11@example.com",
                new UpdateSecurityQuestionsRequest("CorrectPass1!", List.of(
                        new SecurityQuestionAnswerInput(2L, "NewAnswer1"),
                        new SecurityQuestionAnswerInput(3L, "NewAnswer2")
                )));

        assertThat(status.version()).isEqualTo(2);
        verify(recoverySessionRepository).revokeAllByRecoveryRequestId(eq(77L), any());
        verify(passwordResetTokenRepository).revokeAllUnusedByRecoveryRequestId(eq(77L), any());
        verify(recoveryRequestRepository).cancelOpenRequestsByUserId(eq(11L), any());
    }
}
