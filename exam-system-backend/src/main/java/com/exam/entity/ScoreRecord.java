package com.exam.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "score_record")
public class ScoreRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "paper_id", nullable = false)
    private Long paperId;

    @Column(name = "total_score", nullable = false)
    private Integer totalScore;

    @Column(name = "single_score", nullable = false)
    private Integer singleScore;

    @Column(name = "multiple_score", nullable = false)
    private Integer multipleScore;

    @Column(name = "correct_count", nullable = false)
    private Integer correctCount;

    @Column(name = "submit_time")
    private String submitTime;

    private Integer duration;
}
