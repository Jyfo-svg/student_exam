package com.exam.config;

import com.exam.dto.ExamDtos;
import com.exam.entity.Question;
import com.exam.entity.Student;
import com.exam.entity.SysUser;
import com.exam.repository.QuestionRepository;
import com.exam.repository.StudentRepository;
import com.exam.repository.SysUserRepository;
import com.exam.util.JsonUtil;
import com.exam.util.TimeUtil;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {
    private final SysUserRepository userRepository;
    private final StudentRepository studentRepository;
    private final QuestionRepository questionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(SysUserRepository userRepository,
                           StudentRepository studentRepository,
                           QuestionRepository questionRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.questionRepository = questionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedUsers();
        seedStudents();
        seedQuestions();
    }

    private void seedUsers() {
        if (!userRepository.existsByUsername("admin")) {
            createUser("admin", "Admin@123", "超级管理员", "SUPER_ADMIN");
        }
        if (!userRepository.existsByUsername("teacher")) {
            createUser("teacher", "Teacher@123", "课程管理员", "ADMIN");
        }
    }

    private void createUser(String username, String password, String realName, String role) {
        SysUser user = new SysUser();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setRealName(realName);
        user.setRole(role);
        user.setStatus(1);
        user.setCreateTime(TimeUtil.now());
        userRepository.save(user);
    }

    private void seedStudents() {
        if (studentRepository.count() > 0) {
            return;
        }
        String[][] students = {
                {"20260001", "张同学", "计算机科学 2601 班"},
                {"20260002", "李同学", "计算机科学 2601 班"},
                {"20260003", "王同学", "软件工程 2601 班"},
                {"20260004", "陈同学", "软件工程 2601 班"}
        };
        for (String[] row : students) {
            Student student = new Student();
            student.setStudentNo(row[0]);
            student.setName(row[1]);
            student.setClassName(row[2]);
            student.setPassword(passwordEncoder.encode("Student@123"));
            student.setStatus(1);
            student.setExamStatus("NONE");
            student.setCreateTime(TimeUtil.now());
            studentRepository.save(student);
        }
    }

    private void seedQuestions() {
        if (questionRepository.count() > 0) {
            return;
        }
        List<Question> questions = new ArrayList<>();
        questions.add(question("SINGLE", "二进制数 1011 转换为十进制数是多少？",
                options("9", "10", "11", "12"), new String[]{"C"}, 4, 1));
        questions.add(question("SINGLE", "计算机中央处理器中，负责算术运算和逻辑运算的部件是？",
                options("控制器", "运算器", "存储器", "输入设备"), new String[]{"B"}, 4, 2));
        questions.add(question("SINGLE", "HTML 的中文全称是？",
                options("超文本标记语言", "高级传输语言", "数据库查询语言", "通用编程语言"),
                new String[]{"A"}, 4, 3));
        questions.add(question("SINGLE", "操作系统最核心的功能之一是？",
                options("制作演示文稿", "管理计算机软硬件资源", "编辑图片", "发送电子邮件"),
                new String[]{"B"}, 4, 4));
        questions.add(question("SINGLE", "IPv4 地址由多少位二进制数组成？",
                options("16 位", "32 位", "64 位", "128 位"), new String[]{"B"}, 4, 5));
        questions.add(question("SINGLE", "URL 的中文含义是？",
                options("统一资源定位符", "用户登录协议", "网络交换设备", "文件扩展名"),
                new String[]{"A"}, 4, 6));
        questions.add(question("SINGLE", "下列文件扩展名中，通常用于 Microsoft Word 文档的是？",
                options(".pptx", ".xlsx", ".docx", ".mp4"), new String[]{"C"}, 4, 7));
        questions.add(question("SINGLE", "在 Windows 中，复制所选内容的常用快捷键是？",
                options("Ctrl + V", "Ctrl + C", "Ctrl + X", "Ctrl + Z"), new String[]{"B"}, 4, 8));
        questions.add(question("SINGLE", "关于随机存取存储器 RAM，下列说法正确的是？",
                options("断电后数据仍然保留", "通常用于临时存储运行中的数据", "容量永远大于硬盘", "只能读取不能写入"),
                new String[]{"B"}, 4, 9));
        questions.add(question("SINGLE", "关系数据库中最常用的结构化查询语言是？",
                options("HTML", "SQL", "CSS", "JSON"), new String[]{"B"}, 4, 10));
        questions.add(question("SINGLE", "在电子表格公式中，用于锁定单元格行或列的符号是？",
                options("#", "@", "$", "&"), new String[]{"C"}, 4, 11));
        questions.add(question("SINGLE", "1 字节（Byte）等于多少位（bit）？",
                options("4 位", "8 位", "16 位", "32 位"), new String[]{"B"}, 4, 12));
        questions.add(question("SINGLE", "浏览器访问网页时最常用的应用层协议是？",
                options("HTTP/HTTPS", "FTP", "SMTP", "ICMP"), new String[]{"A"}, 4, 13));
        questions.add(question("SINGLE", "收到“账户异常，请点击陌生链接验证”的短信时，较安全的做法是？",
                options("立即点击链接", "回复银行卡号", "通过官方渠道核实", "转发给同学"),
                new String[]{"C"}, 4, 14));
        questions.add(question("SINGLE", "软件开发过程中，用于明确“系统要做什么”的阶段通常是？",
                options("需求分析", "系统上线", "代码格式化", "硬件采购"), new String[]{"A"}, 4, 15));

        questions.add(question("MULTIPLE", "下列设备中属于计算机输入设备的有？",
                options("键盘", "扫描仪", "显示器", "打印机"), new String[]{"A", "B"}, 8, 16));
        questions.add(question("MULTIPLE", "下列属于常见网络拓扑结构的有？",
                options("星型", "总线型", "环型", "光合型"), new String[]{"A", "B", "C"}, 8, 17));
        questions.add(question("MULTIPLE", "下列属于操作系统的是？",
                options("Windows", "Linux", "HarmonyOS", "Microsoft Word"),
                new String[]{"A", "B", "C"}, 8, 18));
        questions.add(question("MULTIPLE", "提升个人信息安全性的有效措施包括？",
                options("使用高强度且不重复的密码", "及时安装系统安全更新", "定期备份重要数据", "将密码公开给同学"),
                new String[]{"A", "B", "C"}, 8, 19));
        questions.add(question("MULTIPLE", "云计算服务通常具备哪些特征？",
                options("按需自助服务", "广泛的网络访问", "资源池化", "只能在本机离线使用"),
                new String[]{"A", "B", "C"}, 8, 20));
        questionRepository.saveAll(questions);
    }

    private Question question(String type, String content, List<ExamDtos.OptionView> options,
                              String[] answer, int score, int sortOrder) {
        Question question = new Question();
        question.setType(type);
        question.setContent(content);
        question.setOptions(JsonUtil.write(options));
        question.setAnswer(JsonUtil.write(List.of(answer)));
        question.setScore(score);
        question.setSortOrder(sortOrder);
        question.setCreateTime(TimeUtil.now());
        return question;
    }

    private List<ExamDtos.OptionView> options(String a, String b, String c, String d) {
        return List.of(
                new ExamDtos.OptionView("A", a),
                new ExamDtos.OptionView("B", b),
                new ExamDtos.OptionView("C", c),
                new ExamDtos.OptionView("D", d)
        );
    }
}
