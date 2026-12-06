package com.exam.repository;

import com.exam.entity.ScoreModifyLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScoreModifyLogRepository extends JpaRepository<ScoreModifyLog, Long> {
    List<ScoreModifyLog> findAllByOrderByIdDesc();
}
