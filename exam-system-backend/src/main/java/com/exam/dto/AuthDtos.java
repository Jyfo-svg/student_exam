package com.exam.dto;

import jakarta.validation.constraints.NotBlank;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record StudentLoginRequest(
            @NotBlank(message = "不能为空") String studentNo,
            @NotBlank(message = "不能为空") String password
    ) {
    }

    public record AdminLoginRequest(
            @NotBlank(message = "不能为空") String username,
            @NotBlank(message = "不能为空") String password
    ) {
    }

    public record LoginResponse(
            String token,
            String username,
            String displayName,
            String role,
            long expiresIn
    ) {
    }

    public record MeResponse(
            Long id,
            String username,
            String displayName,
            String role
    ) {
    }
}
