package com.streamsphere.auth;

import com.streamsphere.auth.dto.LoginRequest;
import com.streamsphere.auth.dto.RegisterRequest;
import com.streamsphere.auth.dto.SecurityQuestionAnswerInput;
import com.streamsphere.auth.entity.RefreshToken;
import com.streamsphere.auth.repository.RefreshTokenRepository;
import com.streamsphere.auth.service.AuthService;
import com.streamsphere.auth.service.SecurityQuestionService;
import com.streamsphere.config.JwtProperties;
import com.streamsphere.exception.DuplicateResourceException;
import com.streamsphere.exception.InvalidRequestException;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private SecurityQuestionService securityQuestionService;
    @Mock private AuthenticationManager authenticationManager;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    private final List<SecurityQuestionAnswerInput> sampleQuestions = List.of(
            new SecurityQuestionAnswerInput(1L, "Moti"),
            new SecurityQuestionAnswerInput(2L, "St Xavier")
    );

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        JwtProperties props = new JwtProperties();
        props.setSecret("unit-test-jwt-signing-secret-must-exceed-256-bits-length");
        props.setAccessTokenExpirationMs(900_000L);
        props.setRefreshTokenExpirationMs(604_800_000L);
        jwtService = new JwtService(props);
        authService = new AuthService(userRepository, refreshTokenRepository, securityQuestionService,
                passwordEncoder, authenticationManager, jwtService, props);
    }

    @Test
    void registerHashesPasswordForcesUserRoleAndConfiguresSecurityQuestions() {
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(securityQuestionService.configureOnRegistration(any(User.class), any())).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setSecurityQuestionsConfigured(true);
            u.setSecurityQuestionsVersion(1);
            return u;
        });
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthService.IssuedSession session = authService.register(
                new RegisterRequest("Alice", "Alice@Example.com", "StrongPass123!", sampleQuestions));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();

        assertThat(saved.getEmail()).isEqualTo("alice@example.com");
        assertThat(saved.getRole()).isEqualTo(Role.USER);
        assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPass123!");
        assertThat(passwordEncoder.matches("StrongPass123!", saved.getPasswordHash())).isTrue();
        assertThat(session.response().token()).isNotBlank();
        assertThat(session.response().user().securityQuestionsConfigured()).isTrue();
        assertThat(session.rawRefreshToken()).isNotBlank();
        verify(securityQuestionService).configureOnRegistration(any(User.class), eq(sampleQuestions));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("dup@example.com")).thenReturn(true);
        assertThatThrownBy(() -> authService.register(
                new RegisterRequest("Dup", "dup@example.com", "Pass12345!", sampleQuestions)))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void refreshRevokesUsedTokenAndRejectsReuse() {
        User user = User.builder().id(5L).email("bob@example.com").fullName("Bob")
                .passwordHash("hash").role(Role.USER).enabled(true).build();
        RefreshToken token = RefreshToken.builder()
                .id(10L)
                .user(user)
                .tokenHash(jwtService.hashToken("raw-refresh"))
                .expiresAt(Instant.now().plusSeconds(3600))
                .revokedAt(Instant.now().minusSeconds(60))
                .build();
        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> authService.refresh("raw-refresh"))
                .isInstanceOf(InvalidRequestException.class);
        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(5L), any());
    }

    @Test
    void loginAuthenticatesAndReturnsUserConfigurationStatus() {
        User user = User.builder().id(7L).email("carol@example.com").fullName("Carol")
                .passwordHash("hash").role(Role.USER).enabled(true).securityQuestionsConfigured(false).build();
        when(userRepository.findByEmailIgnoreCase("carol@example.com")).thenReturn(Optional.of(user));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthService.IssuedSession session = authService.login(new LoginRequest("Carol@example.com", "Secret123!"));
        verify(authenticationManager).authenticate(any());
        assertThat(session.response().user().email()).isEqualTo("carol@example.com");
        assertThat(session.response().user().securityQuestionsConfigured()).isFalse();
    }

    @Test
    void adminLoginEnforcesAdminRole() {
        User regularUser = User.builder().id(8L).email("viewer@example.com").fullName("Viewer")
                .passwordHash("hash").role(Role.USER).enabled(true).build();
        User adminUser = User.builder().id(9L).email("admin@example.com").fullName("Admin")
                .passwordHash("hash").role(Role.ADMIN).enabled(true).build();

        when(userRepository.findByEmailIgnoreCase("viewer@example.com")).thenReturn(Optional.of(regularUser));
        assertThatThrownBy(() -> authService.adminLogin(new LoginRequest("viewer@example.com", "Pass123!")))
                .isInstanceOf(AccessDeniedException.class);

        when(userRepository.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(adminUser));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));
        AuthService.IssuedSession adminSession = authService.adminLogin(new LoginRequest("admin@example.com", "AdminPass123!"));
        assertThat(adminSession.response().user().role()).isEqualTo(Role.ADMIN);
    }
}
