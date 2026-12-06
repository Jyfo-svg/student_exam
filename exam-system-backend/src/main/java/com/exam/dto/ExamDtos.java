package com.exam.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public final class ExamDtos {
    private ExamDtos() {
    }

    public record OptionView(String key, String text) {
    }

    public record QuestionView(
            Long id,
            int index,
            String type,
            String content,
            List<OptionView> options,
            Integer score,
            List<String> savedAnswers
    ) {
    }

    public record PaperView(
            Long paperId,
            String studentName,
            String startTime,
            String endTime,
            String serverTime,
            long durationSeconds,
            List<QuestionView> questions
    ) {
    }

    public record AnswerItem(
            @NotNull(message = "题目 ID 不能为空") Long questionId,
            @NotNull(message = "答案不能为空") List<String> answers
    ) {
    }

    public record SaveAnswerRequest(
            @NotNull(message = "题目 ID 不能为空") Long questionId,
            @NotNull(message = "答案不能为空") List<String> answers
    ) {
    }

    public record SubmitRequest(
            @Valid List<AnswerItem> answers
    ) {
    }

    public record ScoreResult(
            Long scoreId,
            Long studentId,
            String studentNo,
            String studentName,
            String className,
            Integer totalScore,
            Integer singleScore,
            Integer multipleScore,
            Integer correctCount,
            String submitTime,
            Integer duration,
            boolean showAnswers
    ) {
    }

    public record AnswerView(
            Long questionId,
            String type,
            String content,
            List<OptionView> options,
            List<String> selectedKeys,
            List<String> correctKeys,
            boolean correct,
            Integer score
    ) {
    }

    public record ExamResultDetail(
            ScoreResult score,
            List<AnswerView> answers,
            List<String> warnings
    ) {
    }
}
