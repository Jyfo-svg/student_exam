package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.AdminDtos;
import com.exam.entity.ExamPaper;
import com.exam.entity.Student;
import com.exam.repository.ExamAnswerRepository;
import com.exam.repository.ExamPaperRepository;
import com.exam.repository.ScoreRecordRepository;
import com.exam.repository.StudentRepository;
import com.exam.security.AuthPrincipal;
import com.exam.util.CsvUtil;
import com.exam.util.TimeUtil;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class StudentAdminService {
    private final StudentRepository repository;
    private final ExamPaperRepository paperRepository;
    private final ExamAnswerRepository answerRepository;
    private final ScoreRecordRepository scoreRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public StudentAdminService(StudentRepository repository,
                               ExamPaperRepository paperRepository,
                               ExamAnswerRepository answerRepository,
                               ScoreRecordRepository scoreRepository,
                               PasswordEncoder passwordEncoder,
                               AuditService auditService) {
        this.repository = repository;
        this.paperRepository = paperRepository;
        this.answerRepository = answerRepository;
        this.scoreRepository = scoreRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.StudentView> list(String keyword, String className, String examStatus) {
        return repository.search(blankToNull(keyword), blankToNull(className), blankToNull(examStatus))
                .stream().map(this::toView).toList();
    }

    @Transactional
    public AdminDtos.StudentView create(AuthPrincipal principal, AdminDtos.StudentCreateRequest request) {
        if (repository.existsByStudentNo(request.studentNo().trim())) {
            throw new BusinessException("学号已存在");
        }
        Student student = new Student();
        student.setStudentNo(request.studentNo().trim());
        student.setName(request.name().trim());
        student.setClassName(request.className());
        student.setPassword(passwordEncoder.encode(request.password()));
        student.setStatus(1);
        student.setExamStatus("NONE");
        student.setCreateTime(TimeUtil.now());
        student = repository.save(student);
        auditService.log(principal, principal.username(), "STUDENT_CREATE", "新增学生 " + student.getStudentNo());
        return toView(student);
    }

    @Transactional
    public AdminDtos.StudentView update(AuthPrincipal principal, Long id, AdminDtos.StudentUpdateRequest request) {
        Student student = require(id);
        repository.findByStudentNo(request.studentNo().trim())
                .filter(found -> !found.getId().equals(id))
                .ifPresent(found -> {
                    throw new BusinessException("学号已被其他学生使用");
                });
        student.setStudentNo(request.studentNo().trim());
        student.setName(request.name().trim());
        student.setClassName(request.className());
        student.setStatus(request.status());
        student = repository.save(student);
        auditService.log(principal, principal.username(), "STUDENT_UPDATE", "更新学生 " + student.getStudentNo());
        return toView(student);
    }

    @Transactional
    public void resetPassword(AuthPrincipal principal, Long id, String password) {
        Student student = require(id);
        student.setPassword(passwordEncoder.encode(password));
        repository.save(student);
        auditService.log(principal, principal.username(), "STUDENT_RESET_PASSWORD", "重置学生 " + student.getStudentNo() + " 的密码");
    }

    @Transactional
    public void resetExam(AuthPrincipal principal, Long id) {
        Student student = require(id);
        paperRepository.findFirstByStudentIdAndStatusOrderByIdDesc(id, "IN_PROGRESS").ifPresent(paper -> {
            answerRepository.deleteAll(answerRepository.findByPaperId(paper.getId()));
            paper.setStatus("RESET");
            paperRepository.save(paper);
        });
        student.setExamStatus("NONE");
        repository.save(student);
        auditService.log(principal, principal.username(), "STUDENT_RESET_EXAM", "重置学生 " + student.getStudentNo() + " 的考试状态");
    }

    @Transactional
    public void delete(AuthPrincipal principal, Long id) {
        Student student = require(id);
        if (scoreRepository.existsByStudentId(id) || !paperRepository.findByStudentIdOrderByIdDesc(id).isEmpty()) {
            throw new BusinessException("该学生已有考试记录，为保证成绩可追溯，不允许删除");
        }
        repository.delete(student);
        auditService.log(principal, principal.username(), "STUDENT_DELETE", "删除学生 " + student.getStudentNo());
    }

    @Transactional
    public AdminDtos.ImportResult importStudents(AuthPrincipal principal, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("请选择导入文件");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        List<List<String>> rows;
        try {
            rows = filename.endsWith(".xlsx") || filename.endsWith(".xls")
                    ? readExcel(file)
                    : readCsv(file);
        } catch (Exception exception) {
            throw new BusinessException("文件读取失败，请使用系统模板导入");
        }
        if (rows.size() <= 1) {
            throw new BusinessException("导入文件中没有学生数据");
        }
        int created = 0;
        int updated = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            if (row.stream().allMatch(String::isBlank)) {
                continue;
            }
            try {
                if (row.size() < 4) {
                    throw new IllegalArgumentException("列数不足");
                }
                String studentNo = row.get(0).trim();
                String name = row.get(1).trim();
                String className = row.get(2).trim();
                String password = row.get(3).trim();
                if (studentNo.isBlank() || name.isBlank() || password.length() < 6) {
                    throw new IllegalArgumentException("学号、姓名不能为空，初始密码至少 6 位");
                }
                Student student = repository.findByStudentNo(studentNo).orElse(null);
                if (student == null) {
                    student = new Student();
                    student.setStudentNo(studentNo);
                    student.setPassword(passwordEncoder.encode(password));
                    student.setStatus(1);
                    student.setExamStatus("NONE");
                    student.setCreateTime(TimeUtil.now());
                    created++;
                } else {
                    if (password.length() >= 6) {
                        student.setPassword(passwordEncoder.encode(password));
                    }
                    updated++;
                }
                student.setName(name);
                student.setClassName(className);
                repository.save(student);
            } catch (Exception exception) {
                skipped++;
                errors.add("第 " + (i + 1) + " 行：" + exception.getMessage());
            }
            if (errors.size() >= 20) {
                errors.add("错误过多，仅展示前 20 条");
                break;
            }
        }
        auditService.log(principal, principal.username(), "STUDENT_IMPORT",
                "批量导入学生：新增 " + created + "，更新 " + updated + "，跳过 " + skipped);
        return new AdminDtos.ImportResult(created, updated, skipped, errors);
    }

    @Transactional(readOnly = true)
    public byte[] exportStudents() {
        StringBuilder csv = new StringBuilder("\uFEFF");
        csv.append(CsvUtil.row("学号", "姓名", "班级", "状态", "考试状态", "创建时间"));
        repository.findAll().forEach(student -> csv.append(CsvUtil.row(
                student.getStudentNo(), student.getName(), student.getClassName(),
                student.getStatus() == 1 ? "启用" : "禁用",
                examStatusText(student.getExamStatus()), student.getCreateTime()
        )));
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] studentTemplate() {
        String csv = "\uFEFF" + CsvUtil.row("学号", "姓名", "班级", "初始密码")
                + CsvUtil.row("20269999", "示例同学", "计算机科学 2601 班", "Student@123");
        return csv.getBytes(StandardCharsets.UTF_8);
    }

    private List<List<String>> readCsv(MultipartFile file) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (!line.isEmpty() && line.charAt(0) == '\uFEFF') {
                    line = line.substring(1);
                }
                rows.add(CsvUtil.parse(line));
            }
        }
        return rows;
    }

    private List<List<String>> readExcel(MultipartFile file) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        try (var workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();
            for (Row row : sheet) {
                List<String> values = new ArrayList<>();
                for (int i = 0; i < 4; i++) {
                    values.add(formatter.formatCellValue(row.getCell(i)).trim());
                }
                rows.add(values);
            }
        }
        return rows;
    }

    private Student require(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(404, "学生不存在"));
    }

    private AdminDtos.StudentView toView(Student student) {
        return new AdminDtos.StudentView(student.getId(), student.getStudentNo(), student.getName(),
                student.getClassName(), student.getStatus(), student.getExamStatus(), student.getCreateTime());
    }

    private String examStatusText(String status) {
        return switch (status) {
            case "DOING" -> "进行中";
            case "DONE" -> "已考";
            default -> "未考";
        };
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
