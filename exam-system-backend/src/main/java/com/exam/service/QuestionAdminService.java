package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.AdminDtos;
import com.exam.dto.ExamDtos;
import com.exam.entity.Question;
import com.exam.repository.ExamAnswerRepository;
import com.exam.repository.ExamPaperRepository;
import com.exam.repository.QuestionRepository;
import com.exam.security.AuthPrincipal;
import com.exam.util.CsvUtil;
import com.exam.util.JsonUtil;
import com.exam.util.TimeUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class QuestionAdminService {
    private final QuestionRepository repository;
    private final ExamPaperRepository paperRepository;
    private final ExamAnswerRepository answerRepository;
    private final AuditService auditService;

    public QuestionAdminService(QuestionRepository repository,
                                ExamPaperRepository paperRepository,
                                ExamAnswerRepository answerRepository,
                                AuditService auditService) {
        this.repository = repository;
        this.paperRepository = paperRepository;
        this.answerRepository = answerRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.QuestionView> list(String type, String keyword) {
        return repository.findAllByOrderBySortOrderAscIdAsc().stream()
                .filter(question -> type == null || type.isBlank() || type.equals(question.getType()))
                .filter(question -> keyword == null || keyword.isBlank()
                        || question.getContent().toLowerCase().contains(keyword.trim().toLowerCase()))
                .map(this::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminDtos.QuestionBankStatus status() {
        List<Question> questions = repository.findAll();
        long total = questions.size();
        long single = questions.stream().filter(item -> "SINGLE".equals(item.getType())).count();
        long multiple = questions.stream().filter(item -> "MULTIPLE".equals(item.getType())).count();
        int totalScore = questions.stream().mapToInt(Question::getScore).sum();
        List<String> warnings = new ArrayList<>();
        if (total != 20) {
            warnings.add("题库需恰好 20 题，当前 " + total + " 题");
        }
        if (single != 15) {
            warnings.add("单选题需 15 道，当前 " + single + " 道");
        }
        if (multiple != 5) {
            warnings.add("多选题需 5 道，当前 " + multiple + " 道");
        }
        if (totalScore != 100) {
            warnings.add("总分需 100 分，当前 " + totalScore + " 分");
        }
        return new AdminDtos.QuestionBankStatus(total, single, multiple, totalScore, warnings.isEmpty(), warnings);
    }

    @Transactional
    public AdminDtos.QuestionView create(AuthPrincipal principal, AdminDtos.QuestionRequest request) {
        ensureNoActiveExam();
        validate(request);
        if (repository.count() >= 20) {
            throw new BusinessException("题库已满 20 题，请先删除需要替换的题目");
        }
        ensureTypeCapacity(request.type(), null);
        Question question = new Question();
        apply(question, request);
        question.setCreateTime(TimeUtil.now());
        question = repository.save(question);
        auditService.log(principal, principal.username(), "QUESTION_CREATE", "新增试题 #" + question.getId());
        return toView(question);
    }

    @Transactional
    public AdminDtos.QuestionView update(AuthPrincipal principal, Long id, AdminDtos.QuestionRequest request) {
        ensureNoActiveExam();
        validate(request);
        Question question = require(id);
        ensureTypeCapacity(request.type(), id);
        apply(question, request);
        question = repository.save(question);
        auditService.log(principal, principal.username(), "QUESTION_UPDATE", "更新试题 #" + question.getId());
        return toView(question);
    }

    @Transactional
    public void delete(AuthPrincipal principal, Long id) {
        ensureNoActiveExam();
        Question question = require(id);
        if (answerRepository.existsByQuestionId(id)) {
            throw new BusinessException("该试题已有答题记录，为保证成绩可追溯，不允许删除");
        }
        repository.delete(question);
        auditService.log(principal, principal.username(), "QUESTION_DELETE", "删除试题 #" + id);
    }

    @Transactional
    public AdminDtos.ImportResult importQuestions(AuthPrincipal principal, MultipartFile file) {
        ensureNoActiveExam();
        if (file == null || file.isEmpty()) {
            throw new BusinessException("请选择题库文件");
        }
        List<List<String>> rows;
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            rows = reader.lines().filter(line -> !line.isBlank()).map(CsvUtil::parse).toList();
        } catch (Exception exception) {
            throw new BusinessException("题库文件读取失败");
        }
        if (rows.size() != 21) {
            throw new BusinessException("题库文件必须包含表头和恰好 20 行题目");
        }
        List<String> errors = new ArrayList<>();
        int updated = 0;
        int created = 0;
        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            try {
                if (row.size() < 9) {
                    throw new IllegalArgumentException("应为 9 列");
                }
                AdminDtos.QuestionRequest request = new AdminDtos.QuestionRequest(
                        row.get(1).trim().toUpperCase(),
                        row.get(2).trim(),
                        List.of(row.get(3).trim(), row.get(4).trim(), row.get(5).trim(), row.get(6).trim()),
                        List.of(row.get(7).trim().toUpperCase().replaceAll("[^A-D]", "").split("")),
                        Integer.parseInt(row.get(8).trim()),
                        Integer.parseInt(row.get(0).trim())
                );
                validate(request);
                Question question = repository.findFirstBySortOrder(request.sortOrder()).orElse(null);
                if (question == null) {
                    question = new Question();
                    question.setCreateTime(TimeUtil.now());
                    created++;
                } else {
                    updated++;
                }
                apply(question, request);
                repository.save(question);
            } catch (Exception exception) {
                errors.add("第 " + (i + 1) + " 行：" + exception.getMessage());
            }
        }
        if (!errors.isEmpty()) {
            throw new BusinessException("题库导入失败：" + String.join("；", errors.stream().limit(3).toList()));
        }
        AdminDtos.QuestionBankStatus status = status();
        if (!status.valid()) {
            throw new BusinessException("导入后题库不完整：" + String.join("；", status.warnings()));
        }
        auditService.log(principal, principal.username(), "QUESTION_IMPORT",
                "导入题库：新增 " + created + "，更新 " + updated);
        return new AdminDtos.ImportResult(created, updated, 0, List.of());
    }

    @Transactional(readOnly = true)
    public byte[] exportQuestions() {
        StringBuilder csv = new StringBuilder("\uFEFF");
        csv.append(CsvUtil.row("序号", "题型", "题干", "选项A", "选项B", "选项C", "选项D", "正确答案", "分值"));
        for (Question question : repository.findAllByOrderBySortOrderAscIdAsc()) {
            AdminDtos.QuestionView view = toView(question);
            csv.append(CsvUtil.row(view.sortOrder(), view.type(), view.content(),
                    view.options().get(0), view.options().get(1), view.options().get(2), view.options().get(3),
                    String.join("", view.answer()), view.score()));
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] template() {
        String csv = "\uFEFF" + CsvUtil.row("序号", "题型", "题干", "选项A", "选项B", "选项C", "选项D", "正确答案", "分值")
                + CsvUtil.row(1, "SINGLE", "示例单选题", "选项 A", "选项 B", "选项 C", "选项 D", "A", 4);
        return csv.getBytes(StandardCharsets.UTF_8);
    }

    private void validate(AdminDtos.QuestionRequest request) {
        if (!"SINGLE".equals(request.type()) && !"MULTIPLE".equals(request.type())) {
            throw new BusinessException("题型必须为 SINGLE 或 MULTIPLE");
        }
        Set<String> answers = new TreeSet<>(request.answer());
        if (answers.isEmpty() || !Set.of("A", "B", "C", "D").containsAll(answers)) {
            throw new BusinessException("正确答案必须为 A-D 中的一个或多个");
        }
        if ("SINGLE".equals(request.type()) && answers.size() != 1) {
            throw new BusinessException("单选题只能有一个正确答案");
        }
        if (request.options().stream().anyMatch(Objects::isNull)
                || request.options().stream().anyMatch(String::isBlank)) {
            throw new BusinessException("四个选项内容均不能为空");
        }
    }

    private void ensureTypeCapacity(String type, Long excludingId) {
        long count = repository.findAll().stream()
                .filter(question -> !question.getId().equals(excludingId))
                .filter(question -> type.equals(question.getType()))
                .count();
        long max = "SINGLE".equals(type) ? 15 : 5;
        if (count >= max) {
            throw new BusinessException(("SINGLE".equals(type) ? "单选题" : "多选题") + "已达到 " + max + " 道上限");
        }
    }

    private void ensureNoActiveExam() {
        if (paperRepository.existsByStatus("IN_PROGRESS")) {
            throw new BusinessException("当前有学生正在考试，暂不能修改或导入题库");
        }
    }

    private Question require(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(404, "试题不存在"));
    }

    private void apply(Question question, AdminDtos.QuestionRequest request) {
        question.setType(request.type());
        question.setContent(request.content().trim());
        question.setOptions(JsonUtil.write(List.of(
                new ExamDtos.OptionView("A", request.options().get(0).trim()),
                new ExamDtos.OptionView("B", request.options().get(1).trim()),
                new ExamDtos.OptionView("C", request.options().get(2).trim()),
                new ExamDtos.OptionView("D", request.options().get(3).trim())
        )));
        question.setAnswer(JsonUtil.write(request.answer().stream().map(String::toUpperCase).sorted().toList()));
        question.setScore(request.score());
        question.setSortOrder(request.sortOrder());
    }

    private AdminDtos.QuestionView toView(Question question) {
        List<ExamDtos.OptionView> options = JsonUtil.readList(question.getOptions(), ExamDtos.OptionView.class);
        return new AdminDtos.QuestionView(question.getId(), question.getType(), question.getContent(),
                options.stream().map(ExamDtos.OptionView::text).toList(),
                JsonUtil.readStringList(question.getAnswer()), question.getScore(), question.getSortOrder());
    }
}
