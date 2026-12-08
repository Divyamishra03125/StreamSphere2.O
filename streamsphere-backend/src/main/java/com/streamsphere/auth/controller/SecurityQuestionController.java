package com.streamsphere.auth.controller;

import com.streamsphere.auth.dto.SecurityQuestionDto;
import com.streamsphere.auth.service.SecurityQuestionService;
import com.streamsphere.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/security-questions")
@RequiredArgsConstructor
@Tag(name = "Security Questions", description = "Predefined security questions for registration and password recovery")
public class SecurityQuestionController {

    private final SecurityQuestionService securityQuestionService;

    @GetMapping
    @Operation(summary = "List active predefined security questions")
    public ApiResponse<List<SecurityQuestionDto>> listQuestions() {
        return ApiResponse.ok(securityQuestionService.listActiveQuestions());
    }
}
