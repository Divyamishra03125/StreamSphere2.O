package com.streamsphere.auth.service;

import com.streamsphere.admin.dto.*;
import com.streamsphere.admin.entity.AdminAuditLog;
import com.streamsphere.admin.repository.AdminAuditLogRepository;
import com.streamsphere.audit.SecurityAuditLogDto;
import com.streamsphere.audit.SecurityAuditService;
import com.streamsphere.auth.dto.*;
import com.streamsphere.auth.entity.PasswordRecoveryRequest;
import com.streamsphere.auth.entity.PasswordResetToken;
import com.streamsphere.auth.entity.RecoverySession;
import com.streamsphere.auth.repository.PasswordRecoveryRequestRepository;
import com.streamsphere.auth.repository.PasswordResetTokenRepository;
import com.streamsphere.auth.repository.RecoverySessionRepository;
import com.streamsphere.auth.repository.RefreshTokenRepository;
import com.streamsphere.config.RecoveryProperties;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.RateLimitExceededException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.security.JwtService;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordRecoveryService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String GENERIC_VERIFY_FAILURE =
            "Unable to verify your email and security question answers. Please check your details and try again.";

    private final UserRepository userRepository;
    private final PasswordRecoveryRequestRepository recoveryRequestRepository;
    private final RecoverySessionRepository recoverySessionRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AdminAuditLogRepository adminAuditLogRepository;
    private final SecurityAuditService securityAuditService;
    private final SecurityQuestionService securityQuestionService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RecoveryProperties recoveryProperties;

    private final Map<String, Deque<Instant>> failedEmailAttempts = new ConcurrentHashMap<>();
    private final Map<String, Deque<Instant>> failedIpAttempts = new ConcurrentHashMap<>();

    @Transactional
    public RecoveryRequestSubmittedResponse submitRecoveryRequest(
            RecoveryRequestSubmitDto dto,
            String clientIp
    ) {
        User user = verifyEmailAndSecurityAnswers(dto, clientIp);
        Instant now = Instant.now();

        PasswordRecoveryRequest existingOpen = findAndExpireStaleOpenRequest(user.getId(), now);
        if (existingOpen != null) {
            return restoreSessionOnRequest(existingOpen, true, now);
        }

        Duration requestValidity = Duration.ofHours(Math.max(1, recoveryProperties.getRequestExpiryHours()));
        Instant expiresAt = now.plus(requestValidity);
        String sessionSecret = generateOpaqueSecret();
        String sessionHash = jwtService.hashToken(sessionSecret);

        PasswordRecoveryRequest req = recoveryRequestRepository.save(PasswordRecoveryRequest.builder()
                .user(user)
                .email(user.getEmail())
                .sessionSecretHash(sessionHash)
                .verificationStatus(PasswordRecoveryRequest.VerificationStatus.SECURITY_QUESTIONS_VERIFIED)
                .adminStatus(PasswordRecoveryRequest.AdminStatus.PENDING)
                .securityQuestionsVersion(user.getSecurityQuestionsVersion())
                .verifiedAt(now)
                .expiresAt(expiresAt)
                .activeSlotKey(buildActiveSlotKey(user.getId()))
                .build());

        recoverySessionRepository.save(RecoverySession.builder()
                .recoveryRequest(req)
                .sessionTokenHash(sessionHash)
                .createdAt(now)
                .expiresAt(expiresAt)
                .build());

        securityAuditService.log(
                user,
                user,
                req.getId(),
                "RECOVERY_REQUEST_SUBMITTED",
                "SUCCESS",
                "Verified two security questions and created PENDING recovery request #" + req.getId()
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(user)
                .action("RECOVERY_REQUEST_SUBMITTED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("User verified security questions and submitted recovery request #" + req.getId())
                .build());

        return new RecoveryRequestSubmittedResponse(
                true,
                req.getId(),
                user.getFullName(),
                sessionSecret,
                req.getAdminStatus().name(),
                false,
                req.getCreatedAt(),
                req.getExpiresAt(),
                req.getUpdatedAt(),
                "Both security answers verified. Your recovery request has been submitted for administrator approval."
        );
    }

    @Transactional
    public RecoveryRequestSubmittedResponse resumeRecoveryRequest(
            RecoveryRequestSubmitDto dto,
            String clientIp
    ) {
        User user = verifyEmailAndSecurityAnswers(dto, clientIp);
        Instant now = Instant.now();

        PasswordRecoveryRequest existingOpen = findAndExpireStaleOpenRequest(user.getId(), now);
        if (existingOpen != null) {
            return restoreSessionOnRequest(existingOpen, true, now);
        }

        List<PasswordRecoveryRequest> history = recoveryRequestRepository.findLatestByUserId(user.getId());
        if (history.isEmpty()) {
            throw new ResourceNotFoundException(
                    "No existing recovery request was found for this account. Submit a new recovery request instead.");
        }

        PasswordRecoveryRequest latest = history.get(0);
        return restoreSessionOnRequest(latest, true, now);
    }

    @Transactional
    public RecoveryStatusResponse pollRecoveryStatus(Long requestId, String sessionToken) {
        PasswordRecoveryRequest req = resolveVerifiedRequest(requestId, sessionToken);
        Instant now = Instant.now();

        if ((req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.PENDING
                || req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.APPROVED)
                && req.isRequestExpired()) {
            expireRequest(req, now);
        }

        return toStatusResponse(req, null, buildStatusMessage(req));
    }

    @Transactional
    public RecoveryStatusResponse pollRecoveryStatus(RecoveryStatusQueryDto dto) {
        return pollRecoveryStatus(dto.requestId(), dto.sessionToken());
    }

    @Transactional
    public RecoveryResetTokenResponse issueResetToken(Long requestId, String sessionToken) {
        PasswordRecoveryRequest req = resolveVerifiedRequest(requestId, sessionToken);
        Instant now = Instant.now();

        if ((req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.PENDING
                || req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.APPROVED)
                && req.isRequestExpired()) {
            expireRequest(req, now);
            throw new InvalidRequestException("Please submit a new request.");
        }

        if (req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.APPROVED) {
            throw new InvalidRequestException("Password reset credential can only be issued for an APPROVED request.");
        }

        User user = req.getUser();
        if (!user.isSecurityQuestionsConfigured()
                || req.getSecurityQuestionsVersion() != user.getSecurityQuestionsVersion()) {
            throw new InvalidRequestException("Security questions have changed since this request was created.");
        }

        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);

        Duration tokenValidity = Duration.ofMinutes(Math.max(1, recoveryProperties.getResetTokenExpiryMinutes()));
        Instant tokenCap = now.plus(tokenValidity);
        Instant effectiveExpiry = tokenCap.isBefore(req.getExpiresAt()) ? tokenCap : req.getExpiresAt();

        String resetCredential = generateOpaqueSecret();
        String tokenHash = jwtService.hashToken(resetCredential);

        passwordResetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .recoveryRequest(req)
                .tokenHash(tokenHash)
                .createdAt(now)
                .expiresAt(effectiveExpiry)
                .build());

        req.setResetTokenHash(tokenHash);
        req.setResetTokenExpiresAt(effectiveExpiry);
        req.setResetUsedAt(null);
        req = recoveryRequestRepository.save(req);

        securityAuditService.log(
                user,
                user,
                req.getId(),
                "RESET_TOKEN_ISSUED",
                "SUCCESS",
                "Issued single-use reset token bound to verified recovery session"
        );

        return new RecoveryResetTokenResponse(
                req.getId(),
                req.getAdminStatus().name(),
                resetCredential,
                effectiveExpiry,
                "Single-use password reset credential issued."
        );
    }

    @Transactional
    public RecoveryStatusResponse cancelRecoveryRequest(Long requestId, String sessionToken) {
        PasswordRecoveryRequest req = resolveVerifiedRequest(requestId, sessionToken);
        if (req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.PENDING
                && req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.APPROVED) {
            throw new InvalidRequestException("Only PENDING or APPROVED recovery requests can be cancelled.");
        }

        Instant now = Instant.now();
        req.setAdminStatus(PasswordRecoveryRequest.AdminStatus.CANCELLED);
        req.setCancelledAt(now);
        req.setActiveSlotKey(null);
        req.setResetTokenHash(null);
        req.setResetTokenExpiresAt(null);
        req = recoveryRequestRepository.save(req);

        recoverySessionRepository.revokeAllByRecoveryRequestId(req.getId(), now);
        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);

        securityAuditService.log(
                req.getUser(),
                req.getUser(),
                req.getId(),
                "RECOVERY_REQUEST_CANCELLED",
                "SUCCESS",
                "Recovery session cancelled request #" + req.getId()
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(req.getUser())
                .action("RECOVERY_REQUEST_CANCELLED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("Recovery session cancelled request #" + req.getId() + " for " + req.getEmail())
                .build());

        return toStatusResponse(req, null, "Request cancelled.");
    }

    @Transactional
    public RecoveryResetSuccessResponse completePasswordReset(ResetPasswordRequest dto, String effectiveSessionToken) {
        if (!dto.newPassword().equals(dto.confirmPassword())) {
            throw new InvalidRequestException("New password and confirmation do not match.");
        }

        PasswordRecoveryRequest req = resolveVerifiedRequest(dto.requestId(), effectiveSessionToken);
        Instant now = Instant.now();

        if ((req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.PENDING
                || req.getAdminStatus() == PasswordRecoveryRequest.AdminStatus.APPROVED)
                && req.isRequestExpired()) {
            expireRequest(req, now);
            throw new InvalidRequestException("Your recovery request has expired. Please submit a new request.");
        }

        if (req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.APPROVED) {
            throw new InvalidRequestException("Only an APPROVED recovery request can complete a password reset.");
        }

        String providedResetHash = jwtService.hashToken(dto.resetToken().trim());
        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHashWithRequest(providedResetHash)
                .orElseThrow(() -> new InvalidRequestException("Invalid, expired, or already used password reset credential."));

        if (!Objects.equals(resetToken.getRecoveryRequest().getId(), req.getId())
                || !resetToken.isUsable()
                || !req.isResetCredentialValid()) {
            throw new InvalidRequestException("Invalid, expired, or already used password reset credential.");
        }

        User user = req.getUser();
        user.setPasswordHash(passwordEncoder.encode(dto.newPassword()));
        user.setPasswordChangedAt(now);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);

        resetToken.setUsedAt(now);
        passwordResetTokenRepository.save(resetToken);
        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);
        recoverySessionRepository.revokeAllByRecoveryRequestId(req.getId(), now);

        req.setResetUsedAt(now);
        req.setCompletedAt(now);
        req.setAdminStatus(PasswordRecoveryRequest.AdminStatus.COMPLETED);
        req.setActiveSlotKey(null);
        recoveryRequestRepository.save(req);

        refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);

        securityAuditService.log(
                user,
                req.getReviewedByAdmin() != null ? req.getReviewedByAdmin() : user,
                req.getId(),
                "PASSWORD_RESET_COMPLETED",
                "SUCCESS",
                "Password reset completed and prior authentication sessions invalidated"
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(req.getReviewedByAdmin() != null ? req.getReviewedByAdmin() : user)
                .action("PASSWORD_RESET_COMPLETED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("User completed recovery password reset for " + user.getEmail() + "; all prior sessions revoked.")
                .build());

        return new RecoveryResetSuccessResponse("Password reset completed.");
    }

    @Transactional
    public RecoveryResetSuccessResponse completePasswordReset(ResetPasswordRequest dto) {
        return completePasswordReset(dto, dto.sessionToken());
    }

    @Transactional(readOnly = true)
    public RecoveryStatsDto getRecoveryStats() {
        long pending = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.PENDING);
        long approved = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.APPROVED);
        long rejected = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.REJECTED);
        long completed = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.COMPLETED);
        long expired = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.EXPIRED);
        long cancelled = recoveryRequestRepository.countByAdminStatus(PasswordRecoveryRequest.AdminStatus.CANCELLED);
        long total = pending + approved + rejected + completed + expired + cancelled;
        return new RecoveryStatsDto(total, pending, approved, rejected, completed, expired, cancelled);
    }

    @Transactional(readOnly = true)
    public List<RecoveryRequestAdminDto> listRecoveryRequests(String statusFilter) {
        PasswordRecoveryRequest.AdminStatus status = parseStatusFilter(statusFilter);
        List<PasswordRecoveryRequest> items = (status != null)
                ? recoveryRequestRepository.findAllForAdminByStatus(status)
                : recoveryRequestRepository.findAllForAdmin();
        return items.stream()
                .map(RecoveryRequestAdminDto::from)
                .toList();
    }

    @Transactional
    public RecoveryRequestPageDto searchRecoveryRequests(
            String statusFilter,
            String search,
            String sortDir,
            int page,
            int size
    ) {
        expireOverdueRequests();
        PasswordRecoveryRequest.AdminStatus status = parseStatusFilter(statusFilter);
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        int safePage = Math.max(0, page);
        int safeSize = Math.min(50, Math.max(1, size));

        PageRequest pageReq = PageRequest.of(safePage, safeSize, Sort.by(direction, "createdAt"));
        Page<PasswordRecoveryRequest> result;
        if (normalizedSearch != null) {
            String pattern = "%" + normalizedSearch.toLowerCase(Locale.ROOT) + "%";
            result = (status != null)
                    ? recoveryRequestRepository.searchByStatusPagedForAdmin(status, pattern, pageReq)
                    : recoveryRequestRepository.searchAllPagedForAdmin(pattern, pageReq);
        } else {
            result = (status != null)
                    ? recoveryRequestRepository.findByStatusPagedForAdmin(status, pageReq)
                    : recoveryRequestRepository.findAllPagedForAdmin(pageReq);
        }

        List<RecoveryRequestAdminDto> items = result.getContent().stream()
                .map(RecoveryRequestAdminDto::from)
                .toList();

        return new RecoveryRequestPageDto(
                items,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public RecoveryRequestDetailDto getRecoveryRequestDetail(Long requestId) {
        PasswordRecoveryRequest req = recoveryRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Recovery request not found: " + requestId));

        User user = req.getUser();
        List<RecoveryRequestAdminDto> history = recoveryRequestRepository.findHistoryByUserId(user.getId())
                .stream()
                .map(RecoveryRequestAdminDto::from)
                .toList();

        List<AdminAuditLogDto> auditHistory = adminAuditLogRepository
                .findByTargetWithAdmin("PASSWORD_RECOVERY_REQUEST", requestId)
                .stream()
                .map(AdminAuditLogDto::from)
                .toList();

        List<SecurityAuditLogDto> secLogs = securityAuditService.listForRecoveryRequest(requestId);

        return new RecoveryRequestDetailDto(
                RecoveryRequestAdminDto.from(req),
                user.getCreatedAt(),
                user.isEnabled(),
                user.isSecurityQuestionsConfigured(),
                user.getSecurityQuestionsVersion(),
                user.getSecurityQuestionsUpdatedAt(),
                history,
                auditHistory,
                secLogs
        );
    }

    @Transactional(readOnly = true)
    public List<AdminUserDto> listUsersForAdmin() {
        return userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(u -> new AdminUserDto(
                        u.getId(),
                        u.getFullName(),
                        u.getEmail(),
                        u.getRole(),
                        u.isEnabled(),
                        u.isSecurityQuestionsConfigured(),
                        u.getSecurityQuestionsUpdatedAt(),
                        u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public RecoveryRequestAdminDto approveRecoveryRequest(Long requestId, String adminEmail) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        PasswordRecoveryRequest req = recoveryRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Recovery request not found: " + requestId));

        if (req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.PENDING) {
            throw new InvalidRequestException("Only PENDING recovery requests can be approved.");
        }
        Instant now = Instant.now();
        if (req.isRequestExpired()) {
            expireRequest(req, now);
            throw new InvalidRequestException("Recovery request has already expired.");
        }
        if (req.getVerificationStatus() != PasswordRecoveryRequest.VerificationStatus.SECURITY_QUESTIONS_VERIFIED) {
            throw new InvalidRequestException("Security question verification is required before approval.");
        }
        if (!req.getUser().isSecurityQuestionsConfigured()) {
            throw new InvalidRequestException("User security questions are no longer configured.");
        }

        req.setAdminStatus(PasswordRecoveryRequest.AdminStatus.APPROVED);
        req.setReviewedByAdmin(admin);
        req.setReviewedAt(now);
        req = recoveryRequestRepository.save(req);

        securityAuditService.log(
                req.getUser(),
                admin,
                req.getId(),
                "RECOVERY_REQUEST_APPROVED",
                "SUCCESS",
                "Administrator approved recovery request #" + req.getId()
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(admin)
                .action("RECOVERY_REQUEST_APPROVED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("Approved security-question verified password recovery request for " + req.getEmail())
                .build());

        return RecoveryRequestAdminDto.from(req);
    }

    @Transactional
    public RecoveryRequestAdminDto rejectRecoveryRequest(Long requestId, String adminEmail, String reason) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        PasswordRecoveryRequest req = recoveryRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Recovery request not found: " + requestId));

        if (req.getAdminStatus() != PasswordRecoveryRequest.AdminStatus.PENDING) {
            throw new InvalidRequestException("Only PENDING recovery requests can be rejected.");
        }
        if (reason == null || reason.trim().length() < 3) {
            throw new InvalidRequestException("Rejection reason is required.");
        }

        Instant now = Instant.now();
        String cleanReason = reason.trim();
        req.setAdminStatus(PasswordRecoveryRequest.AdminStatus.REJECTED);
        req.setReviewedByAdmin(admin);
        req.setReviewedAt(now);
        req.setRejectionReason(cleanReason);
        req.setActiveSlotKey(null);
        req.setResetTokenHash(null);
        req.setResetTokenExpiresAt(null);
        req = recoveryRequestRepository.save(req);

        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);

        securityAuditService.log(
                req.getUser(),
                admin,
                req.getId(),
                "RECOVERY_REQUEST_REJECTED",
                "SUCCESS",
                "Administrator rejected recovery request #" + req.getId()
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(admin)
                .action("RECOVERY_REQUEST_REJECTED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("Rejected recovery request for " + req.getEmail() + ": " + cleanReason)
                .build());

        return RecoveryRequestAdminDto.from(req);
    }

    @Transactional(readOnly = true)
    public List<AdminAuditLogDto> listAuditLogs() {
        return adminAuditLogRepository.findRecentWithAdmin().stream()
                .limit(100)
                .map(AdminAuditLogDto::from)
                .toList();
    }

    private User verifyEmailAndSecurityAnswers(RecoveryRequestSubmitDto dto, String clientIp) {
        String normalizedEmail = normalizeEmail(dto.email());
        Instant now = Instant.now();

        if (dto.securityQuestions() == null || dto.securityQuestions().size() != 2
                || Objects.equals(dto.securityQuestions().get(0).questionId(), dto.securityQuestions().get(1).questionId())) {
            throw new InvalidRequestException("Please select and answer two different security questions.");
        }

        enforceVerificationRateLimit(normalizedEmail, clientIp, now);

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail).filter(User::isEnabled);
        if (userOpt.isEmpty()) {
            recordFailedVerificationAttempt(normalizedEmail, clientIp, now);
            securityAuditService.log(
                    null,
                    null,
                    null,
                    "RECOVERY_VERIFICATION_FAILED",
                    "FAILED",
                    "Recovery verification failed for unknown or disabled email"
            );
            throw new InvalidRequestException(GENERIC_VERIFY_FAILURE);
        }

        User user = userOpt.get();
        boolean verified = securityQuestionService.verifyUserSecurityAnswers(user, dto.securityQuestions());
        if (!verified) {
            recordFailedVerificationAttempt(normalizedEmail, clientIp, now);
            securityAuditService.log(
                    user,
                    user,
                    null,
                    "RECOVERY_VERIFICATION_FAILED",
                    "FAILED",
                    "Incorrect security questions or answers submitted"
            );
            throw new InvalidRequestException(GENERIC_VERIFY_FAILURE);
        }

        failedEmailAttempts.remove(normalizedEmail);
        return user;
    }

    private void enforceVerificationRateLimit(String email, String clientIp, Instant now) {
        int maxAttempts = Math.max(1, recoveryProperties.getMaxAttempts());
        Duration window = Duration.ofMinutes(Math.max(1, recoveryProperties.getRateLimitMinutes()));
        Instant cutoff = now.minus(window);

        Deque<Instant> emailQueue = failedEmailAttempts.computeIfAbsent(email, k -> new ArrayDeque<>());
        synchronized (emailQueue) {
            pruneOld(emailQueue, cutoff);
            if (emailQueue.size() >= maxAttempts) {
                throw new RateLimitExceededException(
                        "Too many failed verification attempts. Please try again in "
                                + Math.max(1, recoveryProperties.getRateLimitMinutes()) + " minutes.");
            }
        }

        if (clientIp != null && !clientIp.isBlank()) {
            Deque<Instant> ipQueue = failedIpAttempts.computeIfAbsent(clientIp, k -> new ArrayDeque<>());
            int ipMax = maxAttempts * 4;
            synchronized (ipQueue) {
                pruneOld(ipQueue, cutoff);
                if (ipQueue.size() >= ipMax) {
                    throw new RateLimitExceededException("Too many failed verification attempts from this network. Please try again later.");
                }
            }
        }
    }

    private void recordFailedVerificationAttempt(String email, String clientIp, Instant now) {
        Duration window = Duration.ofMinutes(Math.max(1, recoveryProperties.getRateLimitMinutes()));
        Instant cutoff = now.minus(window);

        Deque<Instant> emailQueue = failedEmailAttempts.computeIfAbsent(email, k -> new ArrayDeque<>());
        synchronized (emailQueue) {
            pruneOld(emailQueue, cutoff);
            emailQueue.addLast(now);
        }

        if (clientIp != null && !clientIp.isBlank()) {
            Deque<Instant> ipQueue = failedIpAttempts.computeIfAbsent(clientIp, k -> new ArrayDeque<>());
            synchronized (ipQueue) {
                pruneOld(ipQueue, cutoff);
                ipQueue.addLast(now);
            }
        }
    }

    private void pruneOld(Deque<Instant> queue, Instant cutoff) {
        while (!queue.isEmpty() && queue.peekFirst().isBefore(cutoff)) {
            queue.pollFirst();
        }
    }

    private PasswordRecoveryRequest findAndExpireStaleOpenRequest(Long userId, Instant now) {
        List<PasswordRecoveryRequest> open = recoveryRequestRepository.findOpenRequestsByUserId(userId);
        PasswordRecoveryRequest validOpen = null;
        for (PasswordRecoveryRequest req : open) {
            if (req.isRequestExpired()) {
                expireRequest(req, now);
            } else if (validOpen == null) {
                validOpen = req;
            }
        }
        return validOpen;
    }

    private void expireOverdueRequests() {
        Instant now = Instant.now();
        List<PasswordRecoveryRequest> pending = recoveryRequestRepository
                .findAllForAdminByStatus(PasswordRecoveryRequest.AdminStatus.PENDING);
        for (PasswordRecoveryRequest req : pending) {
            if (req.isRequestExpired()) {
                expireRequest(req, now);
            }
        }
        List<PasswordRecoveryRequest> approved = recoveryRequestRepository
                .findAllForAdminByStatus(PasswordRecoveryRequest.AdminStatus.APPROVED);
        for (PasswordRecoveryRequest req : approved) {
            if (req.isRequestExpired()) {
                expireRequest(req, now);
            }
        }
    }

    private void expireRequest(PasswordRecoveryRequest req, Instant now) {
        req.setAdminStatus(PasswordRecoveryRequest.AdminStatus.EXPIRED);
        req.setActiveSlotKey(null);
        req.setResetTokenHash(null);
        req.setResetTokenExpiresAt(null);
        recoveryRequestRepository.save(req);
        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);
        recoverySessionRepository.revokeAllByRecoveryRequestId(req.getId(), now);
    }

    private RecoveryRequestSubmittedResponse restoreSessionOnRequest(
            PasswordRecoveryRequest req,
            boolean resumedExisting,
            Instant now
    ) {
        recoverySessionRepository.revokeAllByRecoveryRequestId(req.getId(), now);
        passwordResetTokenRepository.revokeAllUnusedByRecoveryRequestId(req.getId(), now);

        String freshSessionSecret = generateOpaqueSecret();
        String freshHash = jwtService.hashToken(freshSessionSecret);
        req.setSessionSecretHash(freshHash);
        req.setResetTokenHash(null);
        req.setResetTokenExpiresAt(null);
        req = recoveryRequestRepository.save(req);

        Instant minSessionExpiry = now.plus(Duration.ofMinutes(15));
        Instant sessionExpiry = req.getExpiresAt().isAfter(minSessionExpiry) ? req.getExpiresAt() : minSessionExpiry;
        recoverySessionRepository.save(RecoverySession.builder()
                .recoveryRequest(req)
                .sessionTokenHash(freshHash)
                .createdAt(now)
                .expiresAt(sessionExpiry)
                .build());

        securityAuditService.log(
                req.getUser(),
                req.getUser(),
                req.getId(),
                "RECOVERY_SESSION_RESTORED",
                "SUCCESS",
                "Restored verified recovery session for request #" + req.getId()
                        + " (status=" + req.getAdminStatus().name() + ")"
        );
        adminAuditLogRepository.save(AdminAuditLog.builder()
                .adminUser(req.getUser())
                .action("RECOVERY_SESSION_RESTORED")
                .targetType("PASSWORD_RECOVERY_REQUEST")
                .targetId(req.getId())
                .details("Restored verified recovery session for request #" + req.getId()
                        + " (status=" + req.getAdminStatus().name() + ")")
                .build());

        return new RecoveryRequestSubmittedResponse(
                true,
                req.getId(),
                req.getUser().getFullName(),
                freshSessionSecret,
                req.getAdminStatus().name(),
                resumedExisting,
                req.getCreatedAt(),
                req.getExpiresAt(),
                req.getUpdatedAt(),
                buildStatusMessage(req)
        );
    }

    private PasswordRecoveryRequest resolveVerifiedRequest(Long requestId, String sessionToken) {
        if (sessionToken == null || sessionToken.isBlank()) {
            throw new InvalidRequestException("Recovery session credential is missing.");
        }
        String candidateHash = jwtService.hashToken(sessionToken.trim());

        RecoverySession session = recoverySessionRepository.findBySessionTokenHashWithRequest(candidateHash)
                .orElseThrow(() -> new InvalidRequestException("Invalid or expired recovery session."));

        if (!session.isActive()) {
            throw new InvalidRequestException("Invalid or expired recovery session.");
        }

        PasswordRecoveryRequest req = session.getRecoveryRequest();
        if (requestId != null && !Objects.equals(req.getId(), requestId)) {
            throw new InvalidRequestException("Only the verified recovery session can access this request.");
        }
        return req;
    }

    private String buildStatusMessage(PasswordRecoveryRequest req) {
        return switch (req.getAdminStatus()) {
            case PENDING -> "Waiting for administrator approval.";
            case APPROVED -> "You can now reset your password.";
            case REJECTED -> req.getRejectionReason() != null && !req.getRejectionReason().isBlank()
                    ? "Your request has been rejected. Reason: " + req.getRejectionReason()
                    : "Your request has been rejected.";
            case EXPIRED -> "Please submit a new request.";
            case COMPLETED -> "Password reset completed.";
            case CANCELLED -> "Request cancelled.";
        };
    }

    private RecoveryStatusResponse toStatusResponse(PasswordRecoveryRequest req, String resetToken, String msg) {
        return new RecoveryStatusResponse(
                req.getId(),
                req.getUser() != null ? req.getUser().getFullName() : null,
                req.getEmail(),
                req.getAdminStatus().name(),
                resetToken,
                msg,
                req.getCreatedAt(),
                req.getUpdatedAt(),
                req.getExpiresAt(),
                req.getRejectionReason()
        );
    }

    private String buildActiveSlotKey(Long userId) {
        return "USER-" + userId;
    }

    private PasswordRecoveryRequest.AdminStatus parseStatusFilter(String statusFilter) {
        if (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)) {
            return null;
        }
        try {
            return PasswordRecoveryRequest.AdminStatus.valueOf(statusFilter.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new InvalidRequestException("Invalid status filter: " + statusFilter);
        }
    }

    private String generateOpaqueSecret() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String normalizeEmail(String raw) {
        return raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
    }
}
