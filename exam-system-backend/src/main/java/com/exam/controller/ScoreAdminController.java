package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.AdminDtos;
import com.exam.entity.SysLog;
import com.exam.security.AuthPrincipal;
import com.exam.service.ScoreAdminService;
import jakarta.validation.Valid;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin/scores")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class ScoreAdminController {
    private final ScoreAdminService service;

    public ScoreAdminController(ScoreAdminService service) {
        this.service = service;
    }

    @GetMapping
    public Result<List<AdminDtos.ScoreView>> list(@RequestParam(required = false) String keyword,
                                                  @RequestParam(required = false) String className,
                                                  @RequestParam(required = false) String sort) {
        return Result.ok(service.list(keyword, className, sort));
    }

    @GetMapping("/stat")
    public Result<AdminDtos.ScoreStat> statistics(@RequestParam(required = false) String keyword,
                                                  @RequestParam(required = false) String className) {
        return Result.ok(service.statistics(keyword, className));
    }

    @GetMapping("/{studentId}/detail")
    public Result<AdminDtos.ScoreDetailView> detail(@PathVariable Long studentId) {
        return Result.ok(service.detail(studentId));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Result<AdminDtos.ScoreView> modify(@AuthenticationPrincipal AuthPrincipal principal,
                                              @PathVariable Long id,
                                              @Valid @RequestBody AdminDtos.ScoreModifyRequest request) {
        return Result.ok(service.modify(principal, id, request));
    }

    @GetMapping("/modify-log")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Result<List<AdminDtos.ScoreModifyLogView>> modifyLogs() {
        return Result.ok(service.modifyLogs());
    }

    @GetMapping("/system-log")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Result<List<SysLog>> systemLogs() {
        return Result.ok(service.systemLogs());
    }

    @GetMapping("/export")
    public ResponseEntity<ByteArrayResource> export(@RequestParam(required = false) String keyword,
                                                    @RequestParam(required = false) String className) {
        byte[] content = service.export(keyword, className);
        String filename = "考试成绩.csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(new ByteArrayResource(content));
    }
}
