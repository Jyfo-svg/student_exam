package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.AuthDtos;
import com.exam.security.AuthPrincipal;
import com.exam.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/student/login")
    public Result<AuthDtos.LoginResponse> studentLogin(@Valid @RequestBody AuthDtos.StudentLoginRequest request) {
        return Result.ok(authService.studentLogin(request));
    }

    @PostMapping("/admin/login")
    public Result<AuthDtos.LoginResponse> adminLogin(@Valid @RequestBody AuthDtos.AdminLoginRequest request) {
        return Result.ok(authService.adminLogin(request));
    }

    @GetMapping("/me")
    public Result<AuthDtos.MeResponse> me(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) {
            return Result.error(401, "未登录");
        }
        return Result.ok(new AuthDtos.MeResponse(principal.id(), principal.username(),
                principal.displayName(), principal.role()));
    }

    @PostMapping("/logout")
    public Result<Void> logout() {
        return Result.ok();
    }
}
