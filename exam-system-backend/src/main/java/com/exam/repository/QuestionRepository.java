package com.exam.repository;

import com.exam.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findAllByOrderBySortOrderAscIdAsc();

    long countByType(String type);

    Optional<Question> findFirstBySortOrder(Integer sortOrder);
}
