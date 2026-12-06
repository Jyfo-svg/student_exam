package com.exam.repository;

import com.exam.entity.ScoreRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ScoreRecordRepository extends JpaRepository<ScoreRecord, Long> {
    Optional<ScoreRecord> findFirstByStudentIdOrderByIdDesc(Long studentId);

    Optional<ScoreRecord> findByPaperId(Long paperId);

    List<ScoreRecord> findAllByOrderByIdDesc();

    boolean existsByStudentId(Long studentId);
}
