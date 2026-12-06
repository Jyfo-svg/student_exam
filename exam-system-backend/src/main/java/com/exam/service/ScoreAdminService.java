package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.AdminDtos;
import com.exam.dto.ExamDtos;
import com.exam.entity.*;
import com.exam.repository.*;
import com.exam.security.AuthPrincipal;
import com.exam.util.CsvUtil;
import com.exam.util.JsonUtil;
import com.exam.util.TimeUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ScoreAdminService {
    private static final List<String> BASE_KEYS = List.of("A", "B", "C", "D");

    private final ScoreRecordRepository scoreRepository;
    private final StudentRepository studentRepository;
    private final ExamPaperRepository paperRepository;
    private final QuestionRepository questionRepository;
    private final ExamAnswerRepository answerRepository;
    private final ScoreModifyLogRepository modifyLogRepository;
    private final SysLogRepository sysLogRepository;
    private final AuditService auditService;

    public ScoreAdminService(ScoreRecordRepository scoreRepository,
                             StudentRepository studentRepository,
                             ExamPaperRepository paperRepository,
                             QuestionRepository questionRepository,
                             ExamAnswerRepository answerRepository,
                             ScoreModifyLogRepository modifyLogRepository,
                             SysLogRepository sysLogRepository,
                             AuditService auditService) {
        this.scoreRepository = scoreRepository;
        this.studentRepository = studentRepository;
        this.paperRepository = paperRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.modifyLogRepository = modifyLogRepository;
        this.sysLogRepository = sysLogRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.ScoreView> list(String keyword, String className, String sort) {
        List<AdminDtos.ScoreView> views = latestRecords(keyword, className);
        if ("score_asc".equals(sort)) {
            views.sort(Comparator.comparing(AdminDtos.ScoreView::totalScore));
        } else if ("studentNo".equals(sort)) {
            views.sort(Comparator.comparing(AdminDtos.ScoreView::studentNo));
        } else {
            views.sort(Comparator.comparing(AdminDtos.ScoreView::totalScore).reversed()
                    .thenComparing(AdminDtos.ScoreView::studentNo));
        }
        return views;
    }

    @Transactional(readOnly = true)
    public AdminDtos.ScoreStat statistics(String keyword, String className) {
        List<AdminDtos.ScoreView> views = latestRecords(keyword, className);
        if (views.isEmpty()) {
            return new AdminDtos.ScoreStat(0, 0, 0, 0, 0, bands(List.of()));
        }
        var summary = views.stream().mapToInt(AdminDtos.ScoreView::totalScore).summaryStatistics();
        long passCount = views.stream().filter(view -> view.totalScore() >= 60).count();
        return new AdminDtos.ScoreStat(
                summary.getCount(),
                Math.round(summary.getAverage() * 10.0) / 10.0,
                summary.getMax(),
                summary.getMin(),
                Math.round(passCount * 1000.0 / views.size()) / 10.0,
                bands(views)
        );
    }

    @Transactional(readOnly = true)
    public AdminDtos.ScoreDetailView detail(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new BusinessException(404, "学生不存在"));
        ScoreRecord score = scoreRepository.findFirstByStudentIdOrderByIdDesc(studentId)
                .orElseThrow(() -> new BusinessException(404, "该学生尚无成绩"));
        ExamPaper paper = paperRepository.findById(score.getPaperId())
                .orElseThrow(() -> new BusinessException(404, "试卷快照不存在"));
        List<Long> order = JsonUtil.readLongList(paper.getQuestionOrder());
        Map<Long, Question> questions = questionRepository.findAllById(order).stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        Map<Long, ExamAnswer> answers = answerRepository.findByPaperId(paper.getId()).stream()
                .collect(Collectors.toMap(ExamAnswer::getQuestionId, Function.identity()));
        Map<String, List<String>> optionOrders = JsonUtil.readStringListMap(paper.getOptionOrders());
        List<AdminDtos.AnswerDetail> details = new ArrayList<>();
        int index = 1;
        for (Long questionId : order) {
            Question question = questions.get(questionId);
            if (question == null) {
                continue;
            }
            List<ExamDtos.OptionView> source = JsonUtil.readList(question.getOptions(), ExamDtos.OptionView.class);
            Map<String, String> sourceText = source.stream()
                    .collect(Collectors.toMap(ExamDtos.OptionView::key, ExamDtos.OptionView::text));
            List<String> originalOrder = optionOrders.getOrDefault(questionId.toString(), BASE_KEYS);
            List<String> displayOptions = originalOrder.stream()
                    .map(key -> sourceText.getOrDefault(key, ""))
                    .toList();
            ExamAnswer answer = answers.get(questionId);
            List<String> selectedDisplay = answer == null
                    ? List.of()
                    : JsonUtil.readStringList(answer.getStudentAnswer());
            List<String> correctDisplay = JsonUtil.readStringList(question.getAnswer()).stream()
                    .map(key -> {
                        int position = originalOrder.indexOf(key);
                        return position >= 0 ? BASE_KEYS.get(position) : key;
                    })
                    .sorted()
                    .toList();
            details.add(new AdminDtos.AnswerDetail(index++, question.getType(), question.getContent(),
                    displayOptions, selectedDisplay, correctDisplay,
                    answer != null && Objects.equals(answer.getIsCorrect(), 1),
                    answer == null ? 0 : answer.getScore()));
        }
        return new AdminDtos.ScoreDetailView(toView(score, student), details);
    }

    @Transactional
    public AdminDtos.ScoreView modify(AuthPrincipal principal, Long scoreId, AdminDtos.ScoreModifyRequest request) {
        if (!principal.isSuperAdmin()) {
            throw new BusinessException(403, "仅超级管理员可以修改成绩");
        }
        ScoreRecord score = scoreRepository.findById(scoreId)
                .orElseThrow(() -> new BusinessException(404, "成绩记录不存在"));
        int oldScore = score.getTotalScore();
        if (oldScore == request.newScore()) {
            throw new BusinessException("新总分与当前总分相同");
        }
        score.setTotalScore(request.newScore());
        scoreRepository.save(score);

        ScoreModifyLog log = new ScoreModifyLog();
        log.setScoreId(score.getId());
        log.setStudentId(score.getStudentId());
        log.setOldScore(oldScore);
        log.setNewScore(request.newScore());
        log.setOperatorId(principal.id());
        log.setOperatorName(principal.username());
        log.setReason(request.reason().trim());
        log.setCreateTime(TimeUtil.now());
        modifyLogRepository.save(log);
        auditService.log(principal, principal.username(), "SCORE_MODIFY",
                "成绩记录 #" + scoreId + " 由 " + oldScore + " 修改为 " + request.newScore() + "，原因：" + request.reason());
        Student student = studentRepository.findById(score.getStudentId())
                .orElseThrow(() -> new BusinessException(404, "学生不存在"));
        return toView(score, student);
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.ScoreModifyLogView> modifyLogs() {
        Map<Long, Student> students = studentRepository.findAll().stream()
                .collect(Collectors.toMap(Student::getId, Function.identity()));
        return modifyLogRepository.findAllByOrderByIdDesc().stream()
                .map(log -> {
                    Student student = students.get(log.getStudentId());
                    return new AdminDtos.ScoreModifyLogView(
                            log.getId(), log.getScoreId(), log.getStudentId(),
                            student == null ? "-" : student.getStudentNo(),
                            student == null ? "-" : student.getName(),
                            log.getOldScore(), log.getNewScore(), log.getOperatorName(),
                            log.getReason(), log.getCreateTime()
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SysLog> systemLogs() {
        return sysLogRepository.findTop200ByOrderByIdDesc();
    }

    @Transactional(readOnly = true)
    public byte[] export(String keyword, String className) {
        StringBuilder csv = new StringBuilder("\uFEFF");
        csv.append(CsvUtil.row("学号", "姓名", "班级", "总分", "单选得分", "多选得分",
                "答对题数", "交卷时间", "用时（秒）"));
        for (AdminDtos.ScoreView view : latestRecords(keyword, className)) {
            csv.append(CsvUtil.row(view.studentNo(), view.name(), view.className(), view.totalScore(),
                    view.singleScore(), view.multipleScore(), view.correctCount(),
                    view.submitTime(), view.duration()));
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private List<AdminDtos.ScoreView> latestRecords(String keyword, String className) {
        Map<Long, ScoreRecord> latest = new LinkedHashMap<>();
        scoreRepository.findAllByOrderByIdDesc()
                .forEach(score -> latest.putIfAbsent(score.getStudentId(), score));
        Map<Long, Student> students = studentRepository.findAll().stream()
                .collect(Collectors.toMap(Student::getId, Function.identity()));
        String normalizedKeyword = keyword == null ? "" : keyword.trim().toLowerCase();
        String normalizedClass = className == null ? "" : className.trim();
        return latest.values().stream()
                .map(score -> {
                    Student student = students.get(score.getStudentId());
                    return student == null ? null : toView(score, student);
                })
                .filter(Objects::nonNull)
                .filter(view -> normalizedKeyword.isBlank()
                        || view.studentNo().toLowerCase().contains(normalizedKeyword)
                        || view.name().toLowerCase().contains(normalizedKeyword))
                .filter(view -> normalizedClass.isBlank()
                        || Objects.equals(normalizedClass, view.className()))
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private List<AdminDtos.ScoreBand> bands(List<AdminDtos.ScoreView> views) {
        return List.of(
                band("90–100", views, 90, 100),
                band("80–89", views, 80, 89),
                band("70–79", views, 70, 79),
                band("60–69", views, 60, 69),
                band("0–59", views, 0, 59)
        );
    }

    private AdminDtos.ScoreBand band(String label, List<AdminDtos.ScoreView> views, int min, int max) {
        long count = views.stream()
                .filter(view -> view.totalScore() >= min && view.totalScore() <= max)
                .count();
        return new AdminDtos.ScoreBand(label, count);
    }

    private AdminDtos.ScoreView toView(ScoreRecord score, Student student) {
        return new AdminDtos.ScoreView(score.getId(), student.getId(), student.getStudentNo(),
                student.getName(), student.getClassName(), score.getTotalScore(),
                score.getSingleScore(), score.getMultipleScore(), score.getCorrectCount(),
                score.getSubmitTime(), score.getDuration());
    }
}
