package com.exam.repository;

import com.exam.entity.SysLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SysLogRepository extends JpaRepository<SysLog, Long> {
    List<SysLog> findTop200ByOrderByIdDesc();
}
