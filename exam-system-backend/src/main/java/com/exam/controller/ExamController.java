package com.exam.controller;

import com.exam.common.Result;
import com.exam.dto.ExamDtos;
import com.exam.security.AuthPrincipal;
import com.exam.service.ExamService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exam")
public class ExamController {
    private final ExamService examService;

    public ExamController(ExamService examService) {
        this.examService = examService;
    }

    @PostMapping("/start")
    public Result<ExamDtos.PaperView> start(@AuthenticationPrincipal AuthPrincipal principal) {
        return Result.ok(examService.start(principal));
    }

    @GetMapping("/paper")
    public Result<ExamDtos.PaperView> paper(@AuthenticationPrincipal AuthPrincipal principal) {
        return Result.ok(examService.getPaper(principal));
    }

    @PostMapping("/answer")
    public Result<ExamDtos.PaperView> answer(@AuthenticationPrincipal AuthPrincipal principal,
                                             @Valid @RequestBody ExamDtos.SaveAnswerRequest request) {
        return Result.ok(examService.saveAnswer(principal, request));
    }

    @PostMapping("/submit")
    public Result<ExamDtos.ScoreResult> submit(@AuthenticationPrincipal AuthPrincipal principal,
                                               @RequestBody(required = false) ExamDtos.SubmitRequest request) {
        return Result.ok(examService.submit(principal, request));
    }

    @GetMapping("/result")
    public Result<ExamDtos.ScoreResult> result(@AuthenticationPrincipal AuthPrincipal principal) {
        return Result.ok(examService.result(principal));
    }

    @GetMapping("/result/detail")
    public Result<ExamDtos.ExamResultDetail> resultDetail(@AuthenticationPrincipal AuthPrincipal principal) {
        return Result.ok(examService.resultDetail(principal));
    }
}
