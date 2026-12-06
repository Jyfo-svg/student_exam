package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.ExamDtos;
import com.exam.entity.*;
import com.exam.repository.*;
import com.exam.security.AuthPrincipal;
import com.exam.util.JsonUtil;
import com.exam.util.TimeUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ExamService {
    private static final List<String> BASE_KEYS = List.of("A", "B", "C", "D");
    private final SecureRandom random = new SecureRandom();

    private final StudentRepository studentRepository;
    private final QuestionRepository questionRepository;
    private final ExamPaperRepository paperRepository;
    private final ExamAnswerRepository answerRepository;
    private final ScoreRecordRepository scoreRepository;
    private final AuditService auditService;
    private final int durationMinutes;

    public ExamService(StudentRepository studentRepository,
                       QuestionRepository questionRepository,
                       ExamPaperRepository paperRepository,
                       ExamAnswerRepository answerRepository,
                       ScoreRecordRepository scoreRepository,
                       AuditService auditService,
                       @Value("${exam.duration-minutes:45}") int durationMinutes) {
        this.studentRepository = studentRepository;
        this.questionRepository = questionRepository;
        this.paperRepository = paperRepository;
        this.answerRepository = answerRepository;
        this.scoreRepository = scoreRepository;
        this.auditService = auditService;
        this.durationMinutes = durationMinutes;
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public ExamDtos.PaperView start(AuthPrincipal principal) {
        Student student = requireStudent(principal.id());
        Optional<ExamPaper> active = paperRepository
                .findFirstByStudentIdAndStatusOrderByIdDesc(student.getId(), "IN_PROGRESS");
        if (active.isPresent()) {
            ExamPaper paper = active.get();
            if (isExpired(paper)) {
                finalizePaper(paper, List.of(), principal);
                throw new BusinessException(409, "考试已超时并自动交卷，请查看成绩");
            }
            return toPaperView(student, paper);
        }
        if ("DONE".equals(student.getExamStatus())) {
            throw new BusinessException(409, "该考生已完成考试，不能重复进入");
        }

        List<Question> questions = questionRepository.findAllByOrderBySortOrderAscIdAsc();
        validateQuestionBank(questions);

        List<Long> questionIds = questions.stream().map(Question::getId).collect(Collectors.toCollection(ArrayList::new));
        shuffle(questionIds);
        Map<String, List<String>> optionOrders = new LinkedHashMap<>();
        for (Question question : questions) {
            List<String> keys = new ArrayList<>(BASE_KEYS);
            shuffle(keys);
            optionOrders.put(question.getId().toString(), keys);
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        ExamPaper paper = new ExamPaper();
        paper.setStudentId(student.getId());
        paper.setQuestionOrder(JsonUtil.write(questionIds));
        paper.setOptionOrders(JsonUtil.write(optionOrders));
        paper.setStartTime(TimeUtil.format(now));
        paper.setEndTime(TimeUtil.format(now.plusMinutes(durationMinutes)));
        paper.setStatus("IN_PROGRESS");
        paper = paperRepository.save(paper);

        student.setExamStatus("DOING");
        studentRepository.save(student);
        auditService.log(principal, principal.username(), "EXAM_START", "生成试卷快照，共 " + questionIds.size() + " 题");
        return toPaperView(student, paper);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public ExamDtos.PaperView getPaper(AuthPrincipal principal) {
        Student student = requireStudent(principal.id());
        ExamPaper paper = paperRepository
                .findFirstByStudentIdAndStatusOrderByIdDesc(student.getId(), "IN_PROGRESS")
                .orElseThrow(() -> new BusinessException(404, "当前没有进行中的考试"));
        if (isExpired(paper)) {
            finalizePaper(paper, List.of(), principal);
            throw new BusinessException(409, "考试已超时并自动交卷，请查看成绩");
        }
        return toPaperView(student, paper);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public ExamDtos.PaperView saveAnswer(AuthPrincipal principal, ExamDtos.SaveAnswerRequest request) {
        Student student = requireStudent(principal.id());
        ExamPaper paper = requireActivePaper(student.getId());
        if (isExpired(paper)) {
            finalizePaper(paper, List.of(), principal);
            throw new BusinessException(409, "考试时间已结束，系统已自动交卷");
        }
        validateQuestionInPaper(paper, request.questionId());
        saveSingleAnswer(paper.getId(), request.questionId(), normalizeDisplayKeys(request.answers()));
        return toPaperView(student, paper);
    }

    @Transactional
    public ExamDtos.ScoreResult submit(AuthPrincipal principal, ExamDtos.SubmitRequest request) {
        Student student = requireStudent(principal.id());
        Optional<ExamPaper> active = paperRepository
                .findFirstByStudentIdAndStatusOrderByIdDesc(student.getId(), "IN_PROGRESS");
        if (active.isEmpty()) {
            return latestResult(student, principal);
        }
        ExamPaper paper = active.get();
        if (request != null && request.answers() != null) {
            for (ExamDtos.AnswerItem item : request.answers()) {
                if (item != null && item.questionId() != null) {
                    validateQuestionInPaper(paper, item.questionId());
                    saveSingleAnswer(paper.getId(), item.questionId(), normalizeDisplayKeys(item.answers()));
                }
            }
        }
        return finalizePaper(paper, List.of(), principal);
    }

    @Transactional(readOnly = true)
    public ExamDtos.ScoreResult result(AuthPrincipal principal) {
        Student student = requireStudent(principal.id());
        return latestResult(student, principal);
    }

    @Transactional(readOnly = true)
    public ExamDtos.ExamResultDetail resultDetail(AuthPrincipal principal) {
        Student student = requireStudent(principal.id());
        ScoreRecord score = scoreRepository.findFirstByStudentIdOrderByIdDesc(student.getId())
                .orElseThrow(() -> new BusinessException(404, "尚未生成成绩"));
        List<ExamDtos.AnswerView> answers = buildStudentAnswerViews(score.getPaperId());
        return new ExamDtos.ExamResultDetail(toScoreResult(student, score), answers,
                List.of("本次考试默认不展示标准答案解析，如对成绩有疑问请联系任课教师。"));
    }

    private ExamDtos.ScoreResult finalizePaper(ExamPaper paper, List<ExamDtos.AnswerItem> ignored, AuthPrincipal principal) {
        Optional<ScoreRecord> existing = scoreRepository.findByPaperId(paper.getId());
        if (existing.isPresent()) {
            Student student = studentRepository.findById(paper.getStudentId())
                    .orElseThrow(() -> new BusinessException(404, "学生不存在"));
            return toScoreResult(student, existing.get());
        }

        List<Long> questionOrder = JsonUtil.readLongList(paper.getQuestionOrder());
        Map<Long, Question> questions = questionRepository.findAllById(questionOrder).stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        Map<String, List<String>> optionOrders = JsonUtil.readStringListMap(paper.getOptionOrders());
        Map<Long, ExamAnswer> storedAnswers = answerRepository.findByPaperId(paper.getId()).stream()
                .collect(Collectors.toMap(ExamAnswer::getQuestionId, Function.identity(), (left, right) -> right));

        int singleScore = 0;
        int multipleScore = 0;
        int correctCount = 0;
        LocalDateTime now = LocalDateTime.now().withNano(0);
        for (Long questionId : questionOrder) {
            Question question = questions.get(questionId);
            if (question == null) {
                continue;
            }
            ExamAnswer answer = storedAnswers.computeIfAbsent(questionId, id -> {
                ExamAnswer created = new ExamAnswer();
                created.setPaperId(paper.getId());
                created.setQuestionId(id);
                created.setStudentAnswer("[]");
                return created;
            });
            List<String> displayKeys = JsonUtil.readStringList(answer.getStudentAnswer());
            List<String> originalOrder = optionOrders.getOrDefault(questionId.toString(), BASE_KEYS);
            Set<String> selectedOriginal = displayKeys.stream()
                    .map(key -> originalKey(key, originalOrder))
                    .filter(Objects::nonNull)
                    .collect(Collectors.toCollection(TreeSet::new));
            Set<String> correct = JsonUtil.readStringList(question.getAnswer()).stream()
                    .collect(Collectors.toCollection(TreeSet::new));
            boolean correctAnswer = !selectedOriginal.isEmpty() && selectedOriginal.equals(correct);
            int score = correctAnswer ? question.getScore() : 0;
            answer.setIsCorrect(correctAnswer ? 1 : 0);
            answer.setScore(score);
            answer.setAnswerTime(TimeUtil.format(now));
            answerRepository.save(answer);
            if (correctAnswer) {
                correctCount++;
                if ("SINGLE".equals(question.getType())) {
                    singleScore += score;
                } else {
                    multipleScore += score;
                }
            }
        }

        ScoreRecord score = new ScoreRecord();
        score.setStudentId(paper.getStudentId());
        score.setPaperId(paper.getId());
        score.setSingleScore(singleScore);
        score.setMultipleScore(multipleScore);
        score.setTotalScore(singleScore + multipleScore);
        score.setCorrectCount(correctCount);
        score.setSubmitTime(TimeUtil.format(now));
        score.setDuration((int) Math.min(
                durationMinutes * 60L,
                Math.max(0, Duration.between(TimeUtil.parse(paper.getStartTime()), now).getSeconds())
        ));
        score = scoreRepository.save(score);

        paper.setStatus(isExpired(paper) ? "TIMEOUT" : "SUBMITTED");
        paper.setScore(score.getTotalScore());
        paperRepository.save(paper);

        Student student = studentRepository.findById(paper.getStudentId())
                .orElseThrow(() -> new BusinessException(404, "学生不存在"));
        student.setExamStatus("DONE");
        studentRepository.save(student);
        auditService.log(principal, principal.username(), "EXAM_SUBMIT",
                "交卷判分，得分 " + score.getTotalScore() + "，用时 " + score.getDuration() + " 秒");
        return toScoreResult(student, score);
    }

    private ExamDtos.ScoreResult latestResult(Student student, AuthPrincipal principal) {
        ScoreRecord score = scoreRepository.findFirstByStudentIdOrderByIdDesc(student.getId())
                .orElseThrow(() -> new BusinessException(404, "尚未生成成绩"));
        return toScoreResult(student, score);
    }

    private ExamDtos.PaperView toPaperView(Student student, ExamPaper paper) {
        List<Long> order = JsonUtil.readLongList(paper.getQuestionOrder());
        Map<Long, Question> questions = questionRepository.findAllById(order).stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        Map<String, List<String>> optionOrders = JsonUtil.readStringListMap(paper.getOptionOrders());
        Map<Long, ExamAnswer> saved = answerRepository.findByPaperId(paper.getId()).stream()
                .collect(Collectors.toMap(ExamAnswer::getQuestionId, Function.identity(), (left, right) -> right));

        List<ExamDtos.QuestionView> questionViews = new ArrayList<>();
        int index = 1;
        for (Long id : order) {
            Question question = questions.get(id);
            if (question == null) {
                continue;
            }
            List<ExamDtos.OptionView> sourceOptions = JsonUtil.readList(question.getOptions(), ExamDtos.OptionView.class);
            Map<String, String> sourceByKey = sourceOptions.stream()
                    .collect(Collectors.toMap(ExamDtos.OptionView::key, ExamDtos.OptionView::text));
            List<String> originalOrder = optionOrders.getOrDefault(id.toString(), BASE_KEYS);
            List<ExamDtos.OptionView> displayedOptions = new ArrayList<>();
            for (int i = 0; i < originalOrder.size(); i++) {
                displayedOptions.add(new ExamDtos.OptionView(
                        BASE_KEYS.get(i),
                        sourceByKey.getOrDefault(originalOrder.get(i), "")
                ));
            }
            List<String> selectedKeys = saved.containsKey(id)
                    ? JsonUtil.readStringList(saved.get(id).getStudentAnswer())
                    : List.of();
            questionViews.add(new ExamDtos.QuestionView(
                    id,
                    index++,
                    question.getType(),
                    question.getContent(),
                    displayedOptions,
                    question.getScore(),
                    selectedKeys
            ));
        }
        LocalDateTime now = LocalDateTime.now();
        long remaining = Math.max(0, Duration.between(now, TimeUtil.parse(paper.getEndTime())).getSeconds());
        return new ExamDtos.PaperView(paper.getId(), student.getName(), paper.getStartTime(), paper.getEndTime(),
                TimeUtil.format(now), remaining, questionViews);
    }

    private List<ExamDtos.AnswerView> buildStudentAnswerViews(Long paperId) {
        ExamPaper paper = paperRepository.findById(paperId)
                .orElseThrow(() -> new BusinessException(404, "试卷不存在"));
        List<Long> order = JsonUtil.readLongList(paper.getQuestionOrder());
        Map<Long, Question> questions = questionRepository.findAllById(order).stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        Map<Long, ExamAnswer> answers = answerRepository.findByPaperId(paperId).stream()
                .collect(Collectors.toMap(ExamAnswer::getQuestionId, Function.identity()));
        Map<String, List<String>> optionOrders = JsonUtil.readStringListMap(paper.getOptionOrders());
        List<ExamDtos.AnswerView> result = new ArrayList<>();
        for (Long id : order) {
            Question question = questions.get(id);
            if (question == null) {
                continue;
            }
            ExamAnswer answer = answers.get(id);
            List<String> selected = answer == null ? List.of() : JsonUtil.readStringList(answer.getStudentAnswer());
            List<String> originalOrder = optionOrders.getOrDefault(id.toString(), BASE_KEYS);
            List<String> originalSelected = selected.stream()
                    .map(key -> originalKey(key, originalOrder))
                    .filter(Objects::nonNull)
                    .toList();
            List<ExamDtos.OptionView> options = JsonUtil.readList(question.getOptions(), ExamDtos.OptionView.class);
            result.add(new ExamDtos.AnswerView(
                    id,
                    question.getType(),
                    question.getContent(),
                    options,
                    originalSelected,
                    JsonUtil.readStringList(question.getAnswer()),
                    answer != null && Objects.equals(answer.getIsCorrect(), 1),
                    answer == null ? 0 : answer.getScore()
            ));
        }
        return result;
    }

    private ExamDtos.ScoreResult toScoreResult(Student student, ScoreRecord score) {
        return new ExamDtos.ScoreResult(score.getId(), student.getId(), student.getStudentNo(), student.getName(),
                student.getClassName(), score.getTotalScore(), score.getSingleScore(), score.getMultipleScore(),
                score.getCorrectCount(), score.getSubmitTime(), score.getDuration(), false);
    }

    private void saveSingleAnswer(Long paperId, Long questionId, List<String> displayKeys) {
        ExamAnswer answer = answerRepository.findByPaperIdAndQuestionId(paperId, questionId)
                .orElseGet(() -> {
                    ExamAnswer created = new ExamAnswer();
                    created.setPaperId(paperId);
                    created.setQuestionId(questionId);
                    return created;
                });
        answer.setStudentAnswer(JsonUtil.write(displayKeys));
        answer.setAnswerTime(TimeUtil.now());
        answerRepository.save(answer);
    }

    private List<String> normalizeDisplayKeys(List<String> answers) {
        if (answers == null) {
            return List.of();
        }
        return answers.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .map(String::toUpperCase)
                .filter(BASE_KEYS::contains)
                .distinct()
                .sorted()
                .toList();
    }

    private String originalKey(String displayKey, List<String> originalOrder) {
        if (displayKey == null || displayKey.length() != 1) {
            return null;
        }
        int index = BASE_KEYS.indexOf(displayKey);
        return index >= 0 && index < originalOrder.size() ? originalOrder.get(index) : null;
    }

    private void validateQuestionInPaper(ExamPaper paper, Long questionId) {
        if (!JsonUtil.readLongList(paper.getQuestionOrder()).contains(questionId)) {
            throw new BusinessException("该题目不属于当前试卷");
        }
    }

    private ExamPaper requireActivePaper(Long studentId) {
        return paperRepository.findFirstByStudentIdAndStatusOrderByIdDesc(studentId, "IN_PROGRESS")
                .orElseThrow(() -> new BusinessException(409, "当前考试已结束"));
    }

    private Student requireStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new BusinessException(404, "学生不存在"));
        if (student.getStatus() != 1) {
            throw new BusinessException(403, "学生账号已被禁用");
        }
        return student;
    }

    private void validateQuestionBank(List<Question> questions) {
        if (questions.size() != 20) {
            throw new BusinessException("题库必须恰好包含 20 道题，当前为 " + questions.size() + " 道");
        }
        long single = questions.stream().filter(question -> "SINGLE".equals(question.getType())).count();
        long multiple = questions.stream().filter(question -> "MULTIPLE".equals(question.getType())).count();
        if (single != 15 || multiple != 5) {
            throw new BusinessException("题库必须包含 15 道单选和 5 道多选");
        }
        int totalScore = questions.stream().mapToInt(Question::getScore).sum();
        if (totalScore != 100) {
            throw new BusinessException("题库总分必须为 100 分，当前为 " + totalScore + " 分");
        }
    }

    private boolean isExpired(ExamPaper paper) {
        return LocalDateTime.now().isAfter(TimeUtil.parse(paper.getEndTime()));
    }

    private <T> void shuffle(List<T> values) {
        for (int i = values.size() - 1; i > 0; i--) {
            int j = random.nextInt(i + 1);
            Collections.swap(values, i, j);
        }
    }

    public Map<String, Object> previewScoring(Question question, Set<String> chosen) {
        Set<String> correct = new HashSet<>(JsonUtil.readStringList(question.getAnswer()));
        boolean isCorrect = !chosen.isEmpty() && chosen.equals(correct);
        return Map.of(
                "correct", isCorrect,
                "score", isCorrect ? question.getScore() : 0
        );
    }
}
