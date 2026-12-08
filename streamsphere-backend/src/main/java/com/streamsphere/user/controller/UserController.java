package com.streamsphere.user.controller;

import com.streamsphere.auth.dto.SecurityQuestionsStatusDto;
import com.streamsphere.auth.dto.SetupSecurityQuestionsRequest;
import com.streamsphere.auth.dto.UpdateSecurityQuestionsRequest;
import com.streamsphere.auth.service.SecurityQuestionService;
import com.streamsphere.common.ApiResponse;
import com.streamsphere.user.dto.ChangePasswordRequest;
import com.streamsphere.user.dto.UpdateProfileRequest;
import com.streamsphere.user.dto.UserDto;
import com.streamsphere.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "Authenticated user profile, password, and security question management")
public class UserController {

    private final UserService userService;
    private final SecurityQuestionService securityQuestionService;

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user's profile")
    public ApiResponse<UserDto> me(@AuthenticationPrincipal UserDetails principal) {
        return ApiResponse.ok(userService.getCurrentProfile(principal.getUsername()));
    }

    @PutMapping("/me")
    @Operation(summary = "Update current user's name and cinema preferences")
    public ApiResponse<UserDto> updateProfile(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ApiResponse.ok(userService.updateProfile(principal.getUsername(), request));
    }

    @PutMapping("/me/password")
    @Operation(summary = "Change password and revoke existing authentication sessions")
    public ApiResponse<Map<String, String>> changePassword(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        userService.changePassword(principal.getUsername(), request);
        return ApiResponse.ok(Map.of("message", "Password updated successfully. Please log in again."));
    }

    @GetMapping("/me/security-questions")
    @Operation(summary = "Check security question configuration status without exposing answers")
    public ApiResponse<SecurityQuestionsStatusDto> getSecurityQuestionsStatus(
            @AuthenticationPrincipal UserDetails principal
    ) {
        return ApiResponse.ok(securityQuestionService.getUserSecurityQuestionsStatus(principal.getUsername()));
    }

    @PostMapping("/me/security-questions/setup")
    @Operation(summary = "One-time setup of two security questions for authenticated existing user")
    public ApiResponse<UserDto> setupSecurityQuestions(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody SetupSecurityQuestionsRequest request
    ) {
        return ApiResponse.ok(securityQuestionService.setupForExistingUser(
                principal.getUsername(), request.securityQuestions()));
    }

    @PutMapping("/me/security-questions")
    @Operation(summary = "Update security questions after confirming current password and cancel active recovery requests")
    public ApiResponse<SecurityQuestionsStatusDto> updateSecurityQuestions(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody UpdateSecurityQuestionsRequest request
    ) {
        return ApiResponse.ok(securityQuestionService.updateSecurityQuestions(principal.getUsername(), request));
    }
}
