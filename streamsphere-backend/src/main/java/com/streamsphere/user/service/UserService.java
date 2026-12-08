package com.streamsphere.user.service;

import com.streamsphere.auth.repository.RefreshTokenRepository;
import com.streamsphere.exception.InvalidRequestException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.user.dto.ChangePasswordRequest;
import com.streamsphere.user.dto.UpdateProfileRequest;
import com.streamsphere.user.dto.UserDto;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;

    public User getByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    public UserDto getCurrentProfile(String email) {
        return UserDto.from(getByEmail(email));
    }

    @Transactional
    public UserDto updateProfile(String email, UpdateProfileRequest request) {
        User user = getByEmail(email);
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.preferredLanguages() != null) {
            user.setPreferredLanguages(joinCsv(request.preferredLanguages()));
        }
        if (request.preferredGenres() != null) {
            user.setPreferredGenres(joinCsv(request.preferredGenres()));
        }
        return UserDto.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = getByEmail(email);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidRequestException("Current password is incorrect.");
        }
        Instant now = Instant.now();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setPasswordChangedAt(now);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);
    }

    private String joinCsv(List<String> values) {
        return values.stream()
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .distinct()
                .reduce((a, b) -> a + "," + b)
                .orElse("");
    }
}
