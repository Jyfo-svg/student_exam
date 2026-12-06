package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.AdminDtos;
import com.exam.security.AuthPrincipal;
import com.exam.service.QuestionAdminService;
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
@RequestMapping("/api/admin/questions")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class QuestionAdminController {
    private final QuestionAdminService service;

    public QuestionAdminController(QuestionAdminService service) {
        this.service = service;
    }

    @GetMapping
    public Result<List<AdminDtos.QuestionView>> list(@RequestParam(required = false) String type,
                                                     @RequestParam(required = false) String keyword) {
        return Result.ok(service.list(type, keyword));
    }

    @GetMapping("/bank-status")
    public Result<AdminDtos.QuestionBankStatus> status() {
        return Result.ok(service.status());
    }

    @PostMapping
    public Result<AdminDtos.QuestionView> create(@AuthenticationPrincipal AuthPrincipal principal,
                                                 @Valid @RequestBody AdminDtos.QuestionRequest request) {
        return Result.ok(service.create(principal, request));
    }

    @PutMapping("/{id}")
    public Result<AdminDtos.QuestionView> update(@AuthenticationPrincipal AuthPrincipal principal,
                                                 @PathVariable Long id,
                                                 @Valid @RequestBody AdminDtos.QuestionRequest request) {
        return Result.ok(service.update(principal, id, request));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        service.delete(principal, id);
        return Result.ok();
    }

    @PostMapping("/import")
    public Result<AdminDtos.ImportResult> importQuestions(@AuthenticationPrincipal AuthPrincipal principal,
                                                          @RequestParam("file") MultipartFile file) {
        return Result.ok(service.importQuestions(principal, file));
    }

    @GetMapping("/template")
    public ResponseEntity<ByteArrayResource> template() {
        return download("题库导入模板.csv", service.template());
    }

    @GetMapping("/export")
    public ResponseEntity<ByteArrayResource> export() {
        return download("题库导出.csv", service.exportQuestions());
    }

    private ResponseEntity<ByteArrayResource> download(String filename, byte[] content) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(new ByteArrayResource(content));
    }
}
