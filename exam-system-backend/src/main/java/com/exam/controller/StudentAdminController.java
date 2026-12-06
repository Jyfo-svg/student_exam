package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.AdminDtos;
import com.exam.security.AuthPrincipal;
import com.exam.service.StudentAdminService;
import jakarta.validation.Valid;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin/students")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class StudentAdminController {
    private final StudentAdminService service;

    public StudentAdminController(StudentAdminService service) {
        this.service = service;
    }

    @GetMapping
    public Result<List<AdminDtos.StudentView>> list(@RequestParam(required = false) String keyword,
                                                    @RequestParam(required = false) String className,
                                                    @RequestParam(required = false) String examStatus) {
        return Result.ok(service.list(keyword, className, examStatus));
    }

    @PostMapping
    public Result<AdminDtos.StudentView> create(@AuthenticationPrincipal AuthPrincipal principal,
                                                @Valid @RequestBody AdminDtos.StudentCreateRequest request) {
        return Result.ok(service.create(principal, request));
    }

    @PutMapping("/{id}")
    public Result<AdminDtos.StudentView> update(@AuthenticationPrincipal AuthPrincipal principal,
                                                @PathVariable Long id,
                                                @Valid @RequestBody AdminDtos.StudentUpdateRequest request) {
        return Result.ok(service.update(principal, id, request));
    }

    @PutMapping("/{id}/password")
    public Result<Void> resetPassword(@AuthenticationPrincipal AuthPrincipal principal,
                                      @PathVariable Long id,
                                      @Valid @RequestBody AdminDtos.ResetPasswordRequest request) {
        service.resetPassword(principal, id, request.password());
        return Result.ok();
    }

    @PutMapping("/{id}/reset-exam")
    public Result<Void> resetExam(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        service.resetExam(principal, id);
        return Result.ok();
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        service.delete(principal, id);
        return Result.ok();
    }

    @PostMapping("/import")
    public Result<AdminDtos.ImportResult> importStudents(@AuthenticationPrincipal AuthPrincipal principal,
                                                         @RequestParam("file") MultipartFile file) {
        return Result.ok(service.importStudents(principal, file));
    }

    @GetMapping("/template")
    public ResponseEntity<ByteArrayResource> template() {
        return download("学生导入模板.csv", service.studentTemplate());
    }

    @GetMapping("/export")
    public ResponseEntity<ByteArrayResource> export() {
        return download("学生名单.csv", service.exportStudents());
    }

    private ResponseEntity<ByteArrayResource> download(String filename, byte[] content) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(new ByteArrayResource(content));
    }
}
