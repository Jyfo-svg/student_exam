package com.exam.repository;

import com.exam.entity.ExamAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExamAnswerRepository extends JpaRepository<ExamAnswer, Long> {
    List<ExamAnswer> findByPaperId(Long paperId);

    Optional<ExamAnswer> findByPaperIdAndQuestionId(Long paperId, Long questionId);

    boolean existsByQuestionId(Long questionId);
}
