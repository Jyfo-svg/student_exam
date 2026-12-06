package com.exam.repository;

import com.exam.entity.ExamPaper;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExamPaperRepository extends JpaRepository<ExamPaper, Long> {
    Optional<ExamPaper> findFirstByStudentIdAndStatusOrderByIdDesc(Long studentId, String status);

    List<ExamPaper> findByStudentIdOrderByIdDesc(Long studentId);

    boolean existsByStatus(String status);
}
