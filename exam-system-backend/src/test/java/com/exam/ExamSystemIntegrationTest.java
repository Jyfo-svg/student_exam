package com.exam;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class ExamSystemIntegrationTest {

    @DynamicPropertySource
    static void overrideDataSource(DynamicPropertyRegistry registry) throws IOException {
        Path dbDir = Files.createTempDirectory("exam-test-");
        dbDir.toFile().deleteOnExit();
        Path dbFile = dbDir.resolve("test-exam.db");
        dbFile.toFile().deleteOnExit();
        registry.add("spring.datasource.url",
                () -> "jdbc:sqlite:" + dbFile.toAbsolutePath() + "?busy_timeout=10000&journal_mode=WAL");
    }

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    private String loginAndGetToken(String endpoint, Map<String, String> payload) throws Exception {
        MvcResult result = mockMvc.perform(post(endpoint)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("token").asText();
    }

    @Test
    void studentExamFlowAndIdempotentSubmit() throws Exception {
        String studentToken = loginAndGetToken("/api/auth/student/login",
                Map.of("studentNo", "20260001", "password", "Student@123"));

        // 1. Start exam -> should generate 20 randomized questions with 4 options each
        MvcResult startResult = mockMvc.perform(post("/api/exam/start")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions.length()").value(20))
                .andReturn();

        JsonNode paper = objectMapper.readTree(startResult.getResponse().getContentAsString()).path("data");
        long firstQuestionId = paper.path("questions").get(0).path("id").asLong();
        assertThat(paper.path("questions").get(0).path("options")).hasSize(4);

        // 2. Save answer for first question
        mockMvc.perform(post("/api/exam/answer")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "questionId", firstQuestionId,
                                "answers", List.of("A")
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions[0].savedAnswers[0]").value("A"));

        // 3. Submit exam (and verify idempotency on second submit)
        MvcResult firstSubmit = mockMvc.perform(post("/api/exam/submit")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentNo").value("20260001"))
                .andReturn();

        MvcResult secondSubmit = mockMvc.perform(post("/api/exam/submit")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode score1 = objectMapper.readTree(firstSubmit.getResponse().getContentAsString()).path("data");
        JsonNode score2 = objectMapper.readTree(secondSubmit.getResponse().getContentAsString()).path("data");
        assertThat(score1.path("scoreId").asLong()).isEqualTo(score2.path("scoreId").asLong());
        assertThat(score1.path("totalScore").asInt()).isEqualTo(score2.path("totalScore").asInt());

        // 4. Query result detail
        mockMvc.perform(get("/api/exam/result/detail")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.answers.length()").value(20));

        // 5. Re-entering exam after completion is rejected with 409
        mockMvc.perform(post("/api/exam/start")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isConflict());
    }

    @Test
    void rbacAndScoreModificationAuditFlow() throws Exception {
        String studentToken = loginAndGetToken("/api/auth/student/login",
                Map.of("studentNo", "20260002", "password", "Student@123"));
        String teacherToken = loginAndGetToken("/api/auth/admin/login",
                Map.of("username", "teacher", "password", "Teacher@123"));
        String superAdminToken = loginAndGetToken("/api/auth/admin/login",
                Map.of("username", "admin", "password", "Admin@123"));

        // Student cannot access admin endpoints
        mockMvc.perform(get("/api/admin/questions/bank-status")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        // Teacher (ADMIN) can check question bank status (20 questions, 100 points)
        mockMvc.perform(get("/api/admin/questions/bank-status")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true))
                .andExpect(jsonPath("$.data.total").value(20))
                .andExpect(jsonPath("$.data.totalScore").value(100));

        // Teacher (ADMIN) cannot access SUPER_ADMIN-only user management
        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // Student 20260002 takes and submits exam so there is a score to modify
        mockMvc.perform(post("/api/exam/start")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk());
        MvcResult submitResult = mockMvc.perform(post("/api/exam/submit")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andReturn();
        long scoreId = objectMapper.readTree(submitResult.getResponse().getContentAsString())
                .path("data").path("scoreId").asLong();

        // Teacher (ADMIN) cannot modify score (403)
        mockMvc.perform(put("/api/admin/scores/" + scoreId)
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "newScore", 95,
                                "reason", "复核加分"
                        ))))
                .andExpect(status().isForbidden());

        // SUPER_ADMIN can modify score and audit log is recorded
        mockMvc.perform(put("/api/admin/scores/" + scoreId)
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "newScore", 95,
                                "reason", "系统复核调分"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalScore").value(95));

        mockMvc.perform(get("/api/admin/scores/modify-log")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].newScore").value(95))
                .andExpect(jsonPath("$.data[0].reason").value("系统复核调分"));
    }
}
