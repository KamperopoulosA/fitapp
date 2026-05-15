package com.densitycoach.templates;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkoutTemplateControllerTest {
  @Autowired
  private MockMvc mockMvc;

  @Test
  void listsSeededMvpTemplates() throws Exception {
    mockMvc.perform(get("/api/v1/templates"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(5)))
        .andExpect(jsonPath("$[0].id").value("push-a"))
        .andExpect(jsonPath("$[0].name").value("Push A"))
        .andExpect(jsonPath("$[0].category").value("PUSH"))
        .andExpect(jsonPath("$[0].plannedSets").value(20))
        .andExpect(jsonPath("$[0].plannedTargetText").value("10x8 REPS / 10x5 REPS"))
        .andExpect(jsonPath("$[0].blocks", hasSize(2)));
  }

  @Test
  void getsTemplateById() throws Exception {
    mockMvc.perform(get("/api/v1/templates/push-b"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value("push-b"))
        .andExpect(jsonPath("$.name").value("Push B"))
        .andExpect(jsonPath("$.intervalType").value("DENSITY"))
        .andExpect(jsonPath("$.estimatedDurationMinutes").value(18))
        .andExpect(jsonPath("$.plannedTargetText").value("8x5 REPS / 4x20 SECONDS"))
        .andExpect(jsonPath("$.blocks[1].name").value("Pseudo Planche Lean"))
        .andExpect(jsonPath("$.blocks[1].target.unit").value("SECONDS"));
  }

  @Test
  void returnsNotFoundForMissingTemplate() throws Exception {
    mockMvc.perform(get("/api/v1/templates/missing-template"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.code").value("NOT_FOUND"));
  }
}
