package com.streamsphere.auth.service;

import com.streamsphere.admin.entity.AdminAuditLog;
import com.streamsphere.admin.repository.AdminAuditLogRepository;
import com.streamsphere.audit.SecurityAuditService;
import com.streamsphere.auth.dto.*;
import com.streamsphere.auth.entity.PasswordRecoveryRequest;
import com.streamsphere.auth.entity.SecurityQuestion;
import com.streamsphere.auth.entity.UserSecurityAnswer;
import com.streamsphere.auth.repository.*;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.user.dto.UserDto;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
public class SecurityQuestionService {

    private final SecurityQuestionRepository securityQuestionRepository;
    private final UserSecurityAnswerRepository userSecurityAnswerRepository;
    private final UserRepository userRepository;
    private final PasswordRecoveryRequestRepository recoveryRequestRepository;
    private final RecoverySessionRepository recoverySessionRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityAuditService securityAuditService;
    private final AdminAuditLogRepository adminAuditLogRepository;

    @Transactional(readOnly = true)
    public List<SecurityQuestionDto> listActiveQuestions() {
        return securityQuestionRepository.findByActiveTrueOrderByIdAsc().stream()
                .map(SecurityQuestionDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SecurityQuestionsStatusDto getUserSecurityQuestionsStatus(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
        List<SecurityQuestionDto> selected = userSecurityAnswerRepository.findByUserIdWithQuestion(user.getId())
                .stream()
                .map(a -> SecurityQuestionDto.from(a.getQuestion()))
                .toList();
        return new SecurityQuestionsStatusDto(
                user.isSecurityQuestionsConfigured(),
                user.getSecurityQuestionsVersion(),
                user.getSecurityQuestionsUpdatedAt(),
                selected
        );
    }

    @Transactional
    public User configureOnRegistration(User user, List<SecurityQuestionAnswerInput> inputs) {
        List<ResolvedQuestionAnswer> resolved = validateAndResolveInputs(inputs);
        saveAnswersForUser(user, resolved, 1);
        securityAuditService.log(
                user,
                user,
                null,
                "SECURITY_QUESTIONS_CONFIGURED",
                "SUCCESS",
                "Configured two security questions during registration"
        );
        return user;
    }

    @Transactional
    public UserDto setupForExistingUser(String email, List<SecurityQuestionAnswerInput> inputs) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .filter(User::isEnabled)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));

        if (user.isSecurityQuestionsConfigured()) {
            throw new InvalidRequestException(
                    "Security questions are already configured. Update them from Profile Security Settings.");
        }

        List<ResolvedQuestionAnswer> resolved = validateAndResolveInputs(inputs);
        int nextVersion = Math.max(1, user.getSecurityQuestionsVersion() + 1);
        saveAnswersForUser(user, resolved, nextVersion);

        securityAuditService.log(
                user,
                user,
                null,
                "SECURITY_QUESTIONS_SETUP",
                "SUCCESS",
                "Existing user completed one-time security questions setup"
        );
        return UserDto.from(user);
    }

    @Transactional
    public SecurityQuestionsStatusDto updateSecurityQuestions(String email, UpdateSecurityQuestionsRequest request) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .filter(User::isEnabled)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            securityAuditService.log(
                    user,
                    user,
                    null,
                    "SECURITY_QUESTIONS_UPDATE",
                    "FAILED",
                    "Current password verification failed while updating security questions"
            );
            throw new InvalidRequestException("Current password verification failed.");
        }

        List<ResolvedQuestionAnswer> resolved = validateAndResolveInputs(request.securityQuestions());
        Instant now = Instant.now();

        // Cancel any active recovery requests when security questions are updated
        List<PasswordRecoveryRequest> openRequests = recoveryRequestRepository.findOpenRequestsByUserId(user.getId());
        for (PasswordRecoveryRequest openReq : openRequests) {
            recoverySessionRepository.revokeAllByRecoveryRequestId(openReq.getId(), now);
            passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(openReq.getId(), now);
        }
        recoveryRequestRepository.cancelOpenRequestsByUserId(user.getId(), now);

        int nextVersion = Math.max(1, user.getSecurityQuestionsVersion() + 1);
        saveAnswersForUser(user, resolved, nextVersion);

        securityAuditService.log(
                user,
                user,
                null,
                "SECURITY_QUESTIONS_UPDATED",
                "SUCCESS",
                "Security questions updated (v" + nextVersion + "); active recovery requests cancelled"
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(user)
                .action("SECURITY_QUESTIONS_UPDATED")
                .targetType("USER")
                .targetId(user.getId())
                .details("User updated security questions (version " + nextVersion + ") and cancelled active recovery requests")
                .build());

        return getUserSecurityQuestionsStatus(user.getEmail());
    }

    @Transactional(readOnly = true)
    public boolean verifyUserSecurityAnswers(User user, List<SecurityQuestionAnswerInput> inputs) {
        if (user == null || !user.isEnabled() || !user.isSecurityQuestionsConfigured() || inputs == null || inputs.size() != 2) {
            return false;
        }
        Long q1 = inputs.get(0).questionId();
        Long q2 = inputs.get(1).questionId();
        if (q1 == null || q2 == null || Objects.equals(q1, q2)) {
            return false;
        }

        List<UserSecurityAnswer> stored = userSecurityAnswerRepository.findByUserIdWithQuestion(user.getId());
        if (stored.size() < 2) {
            return false;
        }

        Map<Long, String> hashByQuestionId = new HashMap<>();
        for (UserSecurityAnswer ans : stored) {
            hashByQuestionId.put(ans.getQuestion().getId(), ans.getAnswerHash());
        }

        String hash1 = hashByQuestionId.get(q1);
        String hash2 = hashByQuestionId.get(q2);
        if (hash1 == null || hash2 == null) {
            return false;
        }

        String norm1 = normalizeAnswer(inputs.get(0).answer());
        String norm2 = normalizeAnswer(inputs.get(1).answer());
        if (norm1.isEmpty() || norm2.isEmpty()) {
            return false;
        }

        boolean match1 = passwordEncoder.matches(norm1, hash1);
        boolean match2 = passwordEncoder.matches(norm2, hash2);
        return match1 && match2;
    }

    public String normalizeAnswer(String raw) {
        if (raw == null) return "";
        return raw.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    private record ResolvedQuestionAnswer(SecurityQuestion question, String normalizedAnswer) {}

    private List<ResolvedQuestionAnswer> validateAndResolveInputs(List<SecurityQuestionAnswerInput> inputs) {
        if (inputs == null || inputs.size() != 2) {
            throw new InvalidRequestException("Please select and answer two different security questions.");
        }
        Long q1 = inputs.get(0).questionId();
        Long q2 = inputs.get(1).questionId();
        if (q1 == null || q2 == null) {
            throw new InvalidRequestException("Both security questions must be selected.");
        }
        if (Objects.equals(q1, q2)) {
            throw new InvalidRequestException("Please select two different security questions.");
        }

        List<SecurityQuestion> activeQuestions = securityQuestionRepository.findByActiveTrueOrderByIdAsc();
        Map<Long, SecurityQuestion> activeById = new HashMap<>();
        for (SecurityQuestion sq : activeQuestions) {
            activeById.put(sq.getId(), sq);
        }

        List<ResolvedQuestionAnswer> resolved = new ArrayList<>(2);
        for (SecurityQuestionAnswerInput input : inputs) {
            SecurityQuestion question = activeById.get(input.questionId());
            if (question == null) {
                throw new InvalidRequestException("Selected security question is invalid or inactive.");
            }
            String normalized = normalizeAnswer(input.answer());
            if (normalized.isEmpty()) {
                throw new InvalidRequestException("Both security question answers are required.");
            }
            resolved.add(new ResolvedQuestionAnswer(question, normalized));
        }
        return resolved;
    }

    private void saveAnswersForUser(User user, List<ResolvedQuestionAnswer> resolved, int version) {
        userSecurityAnswerRepository.deleteAllByUserId(user.getId());
        userSecurityAnswerRepository.flush();

        Instant now = Instant.now();
        for (ResolvedQuestionAnswer item : resolved) {
            userSecurityAnswerRepository.save(UserSecurityAnswer.builder()
                    .user(user)
                    .question(item.question())
                    .answerHash(passwordEncoder.encode(item.normalizedAnswer()))
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
        }

        user.setSecurityQuestionsConfigured(true);
        user.setSecurityQuestionsVersion(version);
        user.setSecurityQuestionsUpdatedAt(now);
        userRepository.save(user);
    }
}
