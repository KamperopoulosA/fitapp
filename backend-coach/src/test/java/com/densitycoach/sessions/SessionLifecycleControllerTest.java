package com.densitycoach.sessions;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class SessionLifecycleControllerTest {
  @Autowired
  private MockMvc mockMvc;

  @Test
  void startsActiveSessionFromTemplate() throws Exception {
    mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"push-a\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.templateId").value("push-a"))
        .andExpect(jsonPath("$.templateName").value("Push A"))
        .andExpect(jsonPath("$.status").value("ACTIVE"))
        .andExpect(jsonPath("$.intervalType").value("EMOM"))
        .andExpect(jsonPath("$.plannedSets", hasSize(20)))
        .andExpect(jsonPath("$.setLogs", hasSize(0)));
  }

  @Test
  void activeSessionCanBeResumed() throws Exception {
    MvcResult started = mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"pull-a\"}"))
        .andExpect(status().isCreated())
        .andReturn();

    String sessionId = JsonTestValue.readString(started, "id");

    mockMvc.perform(get("/api/v1/sessions/active"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(sessionId))
        .andExpect(jsonPath("$.templateId").value("pull-a"))
        .andExpect(jsonPath("$.status").value("ACTIVE"));
  }

  @Test
  void getsSessionById() throws Exception {
    MvcResult started = mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"legs-a\"}"))
        .andExpect(status().isCreated())
        .andReturn();

    String sessionId = JsonTestValue.readString(started, "id");

    mockMvc.perform(get("/api/v1/sessions/{sessionId}", sessionId))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(sessionId))
        .andExpect(jsonPath("$.templateName").value("Legs A"))
        .andExpect(jsonPath("$.status").value("ACTIVE"));
  }

  @Test
  void rejectsStartingSecondActiveSession() throws Exception {
    mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"push-a\"}"))
        .andExpect(status().isCreated());

    mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"push-b\"}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("CONFLICT"));
  }

  @Test
  void cancelsActiveSessionSoNewSessionCanStart() throws Exception {
    MvcResult started = mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"push-a\"}"))
        .andExpect(status().isCreated())
        .andReturn();

    String sessionId = JsonTestValue.readString(started, "id");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/cancel", sessionId))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(sessionId))
        .andExpect(jsonPath("$.status").value("CANCELLED"));

    mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"push-b\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.templateId").value("push-b"))
        .andExpect(jsonPath("$.status").value("ACTIVE"));
  }

  @Test
  void returnsNotFoundWhenNoActiveSessionExists() throws Exception {
    mockMvc.perform(get("/api/v1/sessions/active"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("NOT_FOUND"));
  }

  @Test
  void returnsNotFoundForMissingSession() throws Exception {
    mockMvc.perform(get("/api/v1/sessions/{sessionId}", UUID.randomUUID()))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("NOT_FOUND"));
  }

  @Test
  void returnsNotFoundForMissingTemplate() throws Exception {
    mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"templateId\":\"missing-template\"}"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("NOT_FOUND"));
  }
}
