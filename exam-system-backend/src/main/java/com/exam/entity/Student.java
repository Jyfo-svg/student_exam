package com.exam.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "student")
public class Student {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_no", nullable = false, unique = true)
    private String studentNo;

    @Column(nullable = false)
    private String name;

    @Column(name = "class_name")
    private String className;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private Integer status;

    @Column(name = "exam_status", nullable = false)
    private String examStatus;

    @Column(name = "create_time")
    private String createTime;
}
