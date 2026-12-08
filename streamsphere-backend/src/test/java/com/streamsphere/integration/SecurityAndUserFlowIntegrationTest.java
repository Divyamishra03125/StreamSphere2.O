package com.streamsphere.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.user.entity.Role;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndUserFlowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ContentRepository contentRepository;
    @Autowired private MovieRepository movieRepository;
    @Autowired private TransactionTemplate transactionTemplate;

    private Long sampleContentId;
    private Long q1Id;
    private Long q2Id;
    private Long q3Id;

    @BeforeEach
    void setUp() throws Exception {
        sampleContentId = transactionTemplate.execute(status -> {
            String extId = "sec-sample-" + UUID.randomUUID();
            Content c = contentRepository.save(Content.builder()
                    .externalSource("TEST")
                    .externalId(extId)
                    .contentType(ContentType.MOVIE)
                    .title("Security Flow Test Film")
                    .originalLanguage("Hindi")
                    .releaseYear(2024)
                    .active(true)
                    .build());
            movieRepository.save(Movie.builder().content(c).runtimeMinutes(120).director("Tester").build());
            return c.getId();
        });

        MvcResult qRes = mockMvc.perform(get("/api/security-questions"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode qData = objectMapper.readTree(qRes.getResponse().getContentAsString()).get("data");
        assertThat(qData.size()).isEqualTo(8);
        q1Id = qData.get(0).get("id").asLong();
        q2Id = qData.get(1).get("id").asLong();
        q3Id = qData.get(2).get("id").asLong();
    }

    private String securityQuestionsJson(long idA, String ansA, long idB, String ansB) {
        return "[{\"questionId\":" + idA + ",\"answer\":\"" + ansA + "\"},{\"questionId\":" + idB + ",\"answer\":\"" + ansB + "\"}]";
    }

    @Test
    void registerLoginRefreshRotationAndWatchlistIsolation() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String emailA = "usera-" + suffix + "@streamsphere.local";
        String emailB = "userb-" + suffix + "@streamsphere.local";

        String regBodyA = "{\"fullName\":\"User A\",\"email\":\"" + emailA + "\",\"password\":\"StrongPass123!\",\"securityQuestions\":"
                + securityQuestionsJson(q1Id, "BlueTiger#9", q2Id, "Sunrise High") + "}";

        MvcResult regA = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regBodyA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andExpect(jsonPath("$.user.securityQuestionsConfigured").value(true))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.recoveryCode").doesNotExist())
                .andReturn();

        JsonNode regNode = objectMapper.readTree(regA.getResponse().getContentAsString());
        String tokenA = regNode.get("token").asText();
        Cookie refreshCookie = regA.getResponse().getCookie("ss_refresh_token");
        assertThat(refreshCookie).isNotNull();

        // Duplicate security question rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Dup Q\",\"email\":\"dupq-" + suffix + "@streamsphere.local\",\"password\":\"StrongPass123!\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Ans1", q1Id, "Ans2") + "}"))
                .andExpect(status().isBadRequest());

        // Refresh token rotation and reuse rejection
        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andReturn();
        String rotatedAccessToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isBadRequest());

        MvcResult loginA = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + emailA + "\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        tokenA = objectMapper.readTree(loginA.getResponse().getContentAsString()).get("token").asText();

        String regBodyB = "{\"fullName\":\"User B\",\"email\":\"" + emailB + "\",\"password\":\"StrongPass123!\",\"securityQuestions\":"
                + securityQuestionsJson(q1Id, "PixelFox", q3Id, "Scooby") + "}";
        MvcResult regB = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regBodyB))
                .andExpect(status().isCreated())
                .andReturn();
        String tokenB = objectMapper.readTree(regB.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/watchlist")).andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/watchlist/{id}", sampleContentId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/watchlist")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/watchlist")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(0));

        MvcResult histRes = mockMvc.perform(post("/api/history/progress")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentId\":" + sampleContentId + ",\"progressSeconds\":120,\"durationSeconds\":600}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.progressSeconds").value(120))
                .andReturn();
        long historyId = objectMapper.readTree(histRes.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        mockMvc.perform(delete("/api/history/{id}", historyId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/admin/movies")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Blocked\",\"originalLanguage\":\"Hindi\"}"))
                .andExpect(status().isForbidden());

        assertThat(rotatedAccessToken).isNotBlank();
    }

    @Test
    void existingUserWithoutSecurityQuestionsCanSetupWhenAuthenticatedAndUpdateCancelsActiveRecovery() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "legacy-" + suffix + "@streamsphere.local";
        userRepository.save(User.builder()
                .fullName("Legacy User")
                .email(email)
                .passwordHash(passwordEncoder.encode("LegacyPass123!"))
                .role(Role.USER)
                .enabled(true)
                .securityQuestionsConfigured(false)
                .build());

        // Unauthenticated setup blocked
        mockMvc.perform(post("/api/users/me/security-questions/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"securityQuestions\":" + securityQuestionsJson(q1Id, "Alpha", q2Id, "Beta") + "}"))
                .andExpect(status().isUnauthorized());

        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"LegacyPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.securityQuestionsConfigured").value(false))
                .andReturn();
        String token = objectMapper.readTree(loginRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(post("/api/users/me/security-questions/setup")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"securityQuestions\":" + securityQuestionsJson(q1Id, "AlphaSecret", q2Id, "BetaSchool") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.securityQuestionsConfigured").value(true));

        // Submit a recovery request
        MvcResult recRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "alphasecret", q2Id, "betaschool") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        Cookie recCookie = recRes.getResponse().getCookie("ss_recovery_session");

        // Wrong password fails update
        mockMvc.perform(put("/api/users/me/security-questions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"WrongPass\",\"securityQuestions\":"
                                + securityQuestionsJson(q2Id, "NewAns1", q3Id, "NewAns2") + "}"))
                .andExpect(status().isBadRequest());

        // Valid password updates security questions & cancels active recovery session
        mockMvc.perform(put("/api/users/me/security-questions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"LegacyPass123!\",\"securityQuestions\":"
                                + securityQuestionsJson(q2Id, "NewAns1", q3Id, "NewAns2") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.version").value(2));

        // Prior recovery session revoked
        mockMvc.perform(get("/api/auth/recovery/status").cookie(recCookie))
                .andExpect(status().isBadRequest());
    }

    @Test
    void securityQuestionsAdminAssistedRecoveryFlowEnforcesRateLimitApprovalSessionAndReset() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "rcvy-" + suffix + "@streamsphere.local";
        String adminEmail = "rcvy-admin-" + suffix + "@streamsphere.local";

        userRepository.save(User.builder()
                .fullName("Recovery Reviewer Admin")
                .email(adminEmail)
                .passwordHash(passwordEncoder.encode("AdminPass123!"))
                .role(Role.ADMIN)
                .enabled(true)
                .build());

        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Recovery User\",\"email\":\"" + email + "\",\"password\":\"OldPass123!\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Shadow99", q3Id, "BrunoDog") + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recoveryCode").doesNotExist())
                .andReturn();
        Cookie oldRefreshCookie = reg.getResponse().getCookie("ss_refresh_token");
        String userToken = objectMapper.readTree(reg.getResponse().getContentAsString()).get("token").asText();

        // Obsolete recovery-code endpoints are gone
        mockMvc.perform(get("/api/auth/recovery-code/status")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isNotFound());

        // 5 failed verification attempts trigger 429 rate limit
        String missingEmail = "missing-" + suffix + "@streamsphere.local";
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + missingEmail + "\",\"securityQuestions\":"
                                    + securityQuestionsJson(q1Id, "Wrong1", q3Id, "Wrong2") + "}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value(
                            "Unable to verify your email and security question answers. Please check your details and try again."));
        }
        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + missingEmail + "\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Wrong1", q3Id, "Wrong2") + "}"))
                .andExpect(status().isTooManyRequests());

        // Valid verification (even in reverse question order) creates PENDING request
        MvcResult submitRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"securityQuestions\":"
                                + securityQuestionsJson(q3Id, "brunodog", q1Id, "shadow99") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accepted").value(true))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.sessionToken").isString())
                .andReturn();
        JsonNode submitJson = objectMapper.readTree(submitRes.getResponse().getContentAsString());
        long requestId = submitJson.get("requestId").asLong();
        Cookie recoveryCookie = submitRes.getResponse().getCookie("ss_recovery_session");
        assertThat(recoveryCookie).isNotNull();
        assertThat(recoveryCookie.isHttpOnly()).isTrue();

        // Non-admin blocked
        mockMvc.perform(get("/api/admin/recovery-requests")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Admin logs in, inspects requests (no answers/hashes exposed), and approves
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + adminEmail + "\",\"password\":\"AdminPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult adminList = mockMvc.perform(get("/api/admin/password-recovery-requests/paged?status=PENDING&search=" + email)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].id").value(requestId))
                .andExpect(jsonPath("$.data.items[0].verificationStatus").value("SECURITY_QUESTIONS_VERIFIED"))
                .andReturn();
        assertThat(adminList.getResponse().getContentAsString())
                .doesNotContain("Shadow99")
                .doesNotContain("BrunoDog")
                .doesNotContain("answerHash")
                .doesNotContain("passwordHash");

        mockMvc.perform(post("/api/admin/password-recovery-requests/{id}/approve", requestId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.adminStatus").value("APPROVED"));

        // Duplicate submit or resume returns existing request without creating duplicate
        MvcResult resumeRes = mockMvc.perform(post("/api/auth/recovery/resume")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Shadow99", q3Id, "BrunoDog") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestId").value(requestId))
                .andExpect(jsonPath("$.resumedExisting").value(true))
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andReturn();
        Cookie restoredCookie = resumeRes.getResponse().getCookie("ss_recovery_session");

        // Superseded session cookie revoked
        mockMvc.perform(get("/api/auth/recovery/status").cookie(recoveryCookie))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/auth/recovery/status").cookie(restoredCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.message").value("You can now reset your password."));

        MvcResult tokenRes = mockMvc.perform(post("/api/auth/recovery/reset-token").cookie(restoredCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resetToken").isString())
                .andReturn();
        String resetToken = objectMapper.readTree(tokenRes.getResponse().getContentAsString()).get("resetToken").asText();

        // Complete password reset
        mockMvc.perform(post("/api/auth/reset-password")
                        .cookie(restoredCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"requestId\":" + requestId + ",\"resetToken\":\"" + resetToken + "\",\"newPassword\":\"NewPass123!\",\"confirmPassword\":\"NewPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newRecoveryCode").doesNotExist());

        // Old JWT invalidated immediately via tokenVersion increment
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isUnauthorized());

        // Old refresh token invalidated
        mockMvc.perform(post("/api/auth/refresh").cookie(oldRefreshCookie))
                .andExpect(status().isBadRequest());

        // New password signs in
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"NewPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString());
    }

    @Test
    void adminRejectRecoveryRequestPreventsResetAndLogsReason() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String email = "rej-" + suffix + "@streamsphere.local";
        String adminEmail = "rej-admin-" + suffix + "@streamsphere.local";

        userRepository.save(User.builder()
                .fullName("Rejection Admin")
                .email(adminEmail)
                .passwordHash(passwordEncoder.encode("AdminPass123!"))
                .role(Role.ADMIN)
                .enabled(true)
                .build());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Reject User\",\"email\":\"" + email + "\",\"password\":\"Pass12345!\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Nick1", q2Id, "School1") + "}"))
                .andExpect(status().isCreated());

        MvcResult submitRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"securityQuestions\":"
                                + securityQuestionsJson(q1Id, "Nick1", q2Id, "School1") + "}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode submitJson = objectMapper.readTree(submitRes.getResponse().getContentAsString());
        long reqId = submitJson.get("requestId").asLong();
        String sessionToken = submitJson.get("sessionToken").asText();

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + adminEmail + "\",\"password\":\"AdminPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(post("/api/admin/recovery-requests/{id}/reject", reqId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Owner reported suspicious request\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.adminStatus").value("REJECTED"));

        mockMvc.perform(post("/api/auth/recovery/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"requestId\":" + reqId + ",\"sessionToken\":\"" + sessionToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.resetToken").doesNotExist());
    }
}
