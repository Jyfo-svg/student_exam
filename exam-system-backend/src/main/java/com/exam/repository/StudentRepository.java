package com.exam.repository;

import com.exam.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByStudentNo(String studentNo);

    boolean existsByStudentNo(String studentNo);

    @Query("""
            select s from Student s
            where (:keyword is null
                or lower(s.studentNo) like lower(concat('%', :keyword, '%'))
                or lower(s.name) like lower(concat('%', :keyword, '%')))
              and (:className is null or s.className = :className)
              and (:examStatus is null or s.examStatus = :examStatus)
            order by s.studentNo asc
            """)
    List<Student> search(@Param("keyword") String keyword,
                         @Param("className") String className,
                         @Param("examStatus") String examStatus);
}
