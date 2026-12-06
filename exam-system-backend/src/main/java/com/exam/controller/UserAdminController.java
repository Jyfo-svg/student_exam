package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.AdminDtos;
import com.exam.security.AuthPrincipal;
import com.exam.service.UserAdminService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserAdminController {
    private final UserAdminService service;

    public UserAdminController(UserAdminService service) {
        this.service = service;
    }

    @GetMapping
    public Result<List<AdminDtos.UserView>> list(@RequestParam(required = false) String keyword,
                                                 @RequestParam(required = false) String role,
                                                 @RequestParam(required = false) Integer status) {
        return Result.ok(service.list(keyword, role, status));
    }

    @PostMapping
    public Result<AdminDtos.UserView> create(@AuthenticationPrincipal AuthPrincipal principal,
                                             @Valid @RequestBody AdminDtos.UserCreateRequest request) {
        return Result.ok(service.create(principal, request));
    }

    @PutMapping("/{id}")
    public Result<AdminDtos.UserView> update(@AuthenticationPrincipal AuthPrincipal principal,
                                             @PathVariable Long id,
                                             @Valid @RequestBody AdminDtos.UserUpdateRequest request) {
        return Result.ok(service.update(principal, id, request));
    }

    @PutMapping("/{id}/password")
    public Result<Void> resetPassword(@AuthenticationPrincipal AuthPrincipal principal,
                                      @PathVariable Long id,
                                      @Valid @RequestBody AdminDtos.ResetPasswordRequest request) {
        service.resetPassword(principal, id, request.password());
        return Result.ok();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        service.delete(principal, id);
        return Result.ok();
    }
}
