package com.exam.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class AdminDtos {
    private AdminDtos() {
    }

    public record UserView(
            Long id,
            String username,
            String realName,
            String role,
            Integer status,
            String lastLoginTime,
            String createTime
    ) {
    }

    public record UserCreateRequest(
            @NotBlank(message = "不能为空") @Size(max = 40) String username,
            @NotBlank(message = "不能为空") @Size(min = 6, max = 64) String password,
            @NotBlank(message = "不能为空") String realName,
            @NotBlank(message = "不能为空") String role
    ) {
    }

    public record UserUpdateRequest(
            @NotBlank(message = "不能为空") String realName,
            @NotBlank(message = "不能为空") String role,
            @NotNull(message = "不能为空") Integer status
    ) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "不能为空") @Size(min = 6, max = 64) String password
    ) {
    }

    public record StudentView(
            Long id,
            String studentNo,
            String name,
            String className,
            Integer status,
            String examStatus,
            String createTime
    ) {
    }

    public record StudentCreateRequest(
            @NotBlank(message = "不能为空") String studentNo,
            @NotBlank(message = "不能为空") String name,
            String className,
            @NotBlank(message = "不能为空") @Size(min = 6, max = 64) String password
    ) {
    }

    public record StudentUpdateRequest(
            @NotBlank(message = "不能为空") String studentNo,
            @NotBlank(message = "不能为空") String name,
            String className,
            @NotNull(message = "不能为空") Integer status
    ) {
    }

    public record QuestionView(
            Long id,
            String type,
            String content,
            List<String> options,
            List<String> answer,
            Integer score,
            Integer sortOrder
    ) {
    }

    public record QuestionRequest(
            @NotBlank(message = "不能为空") String type,
            @NotBlank(message = "不能为空") String content,
            @NotEmpty(message = "不能为空") @Size(min = 4, max = 4, message = "必须为 4 个") List<String> options,
            @NotEmpty(message = "不能为空") List<String> answer,
            @NotNull(message = "不能为空") @Min(1) @Max(20) Integer score,
            @NotNull(message = "不能为空") Integer sortOrder
    ) {
    }

    public record QuestionBankStatus(
            long total,
            long single,
            long multiple,
            int totalScore,
            boolean valid,
            List<String> warnings
    ) {
    }

    public record ScoreView(
            Long id,
            Long studentId,
            String studentNo,
            String name,
            String className,
            Integer totalScore,
            Integer singleScore,
            Integer multipleScore,
            Integer correctCount,
            String submitTime,
            Integer duration
    ) {
    }

    public record ScoreStat(
            long count,
            double average,
            int highest,
            int lowest,
            double passRate,
            List<ScoreBand> bands
    ) {
    }

    public record ScoreBand(String label, long count) {
    }

    public record ScoreDetailView(
            ScoreView score,
            List<AnswerDetail> answers
    ) {
    }

    public record AnswerDetail(
            int index,
            String type,
            String content,
            List<String> options,
            List<String> studentAnswer,
            List<String> correctAnswer,
            boolean correct,
            Integer score
    ) {
    }

    public record ScoreModifyRequest(
            @NotNull(message = "不能为空") @Min(0) @Max(100) Integer newScore,
            @NotBlank(message = "修改原因不能为空") @Size(max = 500) String reason
    ) {
    }

    public record ScoreModifyLogView(
            Long id,
            Long scoreId,
            Long studentId,
            String studentNo,
            String studentName,
            Integer oldScore,
            Integer newScore,
            String operatorName,
            String reason,
            String createTime
    ) {
    }

    public record ImportResult(int created, int updated, int skipped, List<String> errors) {
    }
}
