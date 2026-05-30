package com.densitycoach.sessions;

import static org.hamcrest.Matchers.hasSize;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.densitycoach.coach.AiAdviceStatus;
import com.densitycoach.coach.AiProgressionAdviceResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class SessionCompletionControllerTest {
  @Autowired
  private MockMvc mockMvc;

  @MockBean
  private com.densitycoach.coach.ProgressionAiService aiService;

  @BeforeEach
  void stubAiService() {
    when(aiService.enrich(any())).thenReturn(new AiProgressionAdviceResult(
        AiAdviceStatus.DISABLED,
        "test",
        "deterministic",
        "AI coach is disabled; deterministic progression is active.",
        "Use the rules engine target.",
        java.util.List.of(),
        java.util.List.of(),
        null,
        1.0,
        null
    ));
  }

  @Test
  void completesActiveSessionAndReturnsSummary() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var firstBlockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");
    var secondBlockId = JsonTestValue.readPointer(session, "/plannedSets/10/exerciseId");

    logSet(sessionId, firstBlockId, 1, 8, "COMPLETED");
    logSet(sessionId, firstBlockId, 2, 6, "FAILED");
    logSet(sessionId, secondBlockId, 1, 0, "SKIPPED");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"rpe":8,"jointStress":"MILD","difficulty":"HARD","notes":"Faded near the end."}
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sessionId").value(sessionId))
        .andExpect(jsonPath("$.templateName").value("Push A"))
        .andExpect(jsonPath("$.plannedTargetText").value("Ring Push-Up: 10 sets x 8 REPS / Pike Push-Up: 10 sets x 5 REPS"))
        .andExpect(jsonPath("$.completedResultText").value("Ring Push-Up: 1x8 REPS + Ring Push-Up: 1x6 REPS + Pike Push-Up: 1x0 REPS"))
        .andExpect(jsonPath("$.totals.totalPlannedReps").value(130))
        .andExpect(jsonPath("$.totals.totalCompletedReps").value(14))
        .andExpect(jsonPath("$.totals.completedSets").value(1))
        .andExpect(jsonPath("$.totals.failedSets").value(1))
        .andExpect(jsonPath("$.totals.skippedSets").value(1))
        .andExpect(jsonPath("$.setResults", hasSize(3)))
        .andExpect(jsonPath("$.blocksSummary", hasSize(2)))
        .andExpect(jsonPath("$.rpe").value(8))
        .andExpect(jsonPath("$.jointStress").value("MILD"))
        .andExpect(jsonPath("$.difficulty").value("HARD"))
        .andExpect(jsonPath("$.notes").value("Faded near the end."))
        .andExpect(jsonPath("$.nextTarget.classification").value("FAILED"))
        .andExpect(jsonPath("$.nextTarget.decision").value("DELOAD"))
        .andExpect(jsonPath("$.nextTarget.targetText").value("Ring Push-Up: 10x7 / Pike Push-Up: 10x4"))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets", hasSize(2)))
        .andExpect(jsonPath("$.nextTarget.snapshot.rulesetVersion").value("progression-v2"))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets[0].snapshot.previousTargetText").value("10 sets x 8 REPS"))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets[0].whyThisTarget").isNotEmpty())
        .andExpect(jsonPath("$.nextTarget.progressionLever").value("Reduce reps by 1"));

    mockMvc.perform(get("/api/v1/sessions/{sessionId}", sessionId))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("COMPLETED"))
        .andExpect(jsonPath("$.completedAt").isNotEmpty());
  }

  @Test
  void completionReturnsSummaryWithoutWaitingForSlowAiAdvice() throws Exception {
    when(aiService.enrich(any())).thenAnswer(invocation -> {
      Thread.sleep(2000);
      return new AiProgressionAdviceResult(
          AiAdviceStatus.GENERATED,
          "test",
          "slow-model",
          "Generated after the summary response.",
          "Generated after the summary response.",
          java.util.List.of("Keep the deterministic target."),
          java.util.List.of(),
          null,
          0.8,
          null
      );
    });
    var session = startSession("pull-a");
    var sessionId = JsonTestValue.readString(session, "id");

    var started = System.nanoTime();
    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"rpe\":7,\"jointStress\":\"NONE\",\"energy\":\"NORMAL\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sessionId").value(sessionId));
    var elapsedMs = Math.round((System.nanoTime() - started) / 1_000_000.0);

    assertThat(elapsedMs).isLessThan(1500);
  }

  @Test
  void getsCompletedSessionSummary() throws Exception {
    var session = startSession("pull-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");
    logSet(sessionId, blockId, 1, 4, "COMPLETED");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isOk());

    mockMvc.perform(get("/api/v1/sessions/{sessionId}/summary", sessionId))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sessionId").value(sessionId))
        .andExpect(jsonPath("$.templateName").value("Pull A"))
        .andExpect(jsonPath("$.totals.completedSets").value(1))
        .andExpect(jsonPath("$.nextTarget.confidence").isNumber());
  }

  @Test
  void emptyFinishKeepsSelectedTemplateAndNoSetsLoggedResult() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.templateName").value("Push A"))
        .andExpect(jsonPath("$.completedResultText").value("No sets logged"))
        .andExpect(jsonPath("$.totals.totalPlannedReps").value(130))
        .andExpect(jsonPath("$.totals.totalCompletedReps").value(0))
        .andExpect(jsonPath("$.nextTarget.targetText").value("Ring Push-Up: 10x8 / Pike Push-Up: 10x5"))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets", hasSize(2)));
  }

  @Test
  void mixedUnitSummaryPreservesRepsAndSeconds() throws Exception {
    var session = startSession("push-b");
    var sessionId = JsonTestValue.readString(session, "id");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.templateName").value("Push B"))
        .andExpect(jsonPath("$.plannedTargetText").value("Weighted Dip: 8 sets x 5 REPS / Pseudo Planche Lean: 4 sets x 20 SECONDS"))
        .andExpect(jsonPath("$.totals.planned[0].unit").value("REPS"))
        .andExpect(jsonPath("$.totals.planned[0].value").value(40))
        .andExpect(jsonPath("$.totals.planned[1].unit").value("SECONDS"))
        .andExpect(jsonPath("$.totals.planned[1].value").value(80))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets[0].snapshot.rulesetVersion").value("progression-v2"))
        .andExpect(jsonPath("$.nextTarget.exerciseTargets", hasSize(2)));
  }

  @Test
  void duplicateCompletionReturnsExistingSummary() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isOk());

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.sessionId").value(sessionId))
        .andExpect(jsonPath("$.templateName").value("Push A"));
  }

  @Test
  void rejectsSummaryBeforeCompletion() throws Exception {
    var session = startSession("legs-a");
    var sessionId = JsonTestValue.readString(session, "id");

    mockMvc.perform(get("/api/v1/sessions/{sessionId}/summary", sessionId))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("CONFLICT"));
  }

  @Test
  void validatesCompletionRequest() throws Exception {
    var session = startSession("pull-b");
    var sessionId = JsonTestValue.readString(session, "id");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/complete", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"rpe\":11}"))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
  }

  private MvcResult startSession(String templateId) throws Exception {
    return mockMvc.perform(post("/api/v1/sessions")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"templateId":"%s"}
                """.formatted(templateId)))
        .andExpect(status().isCreated())
        .andReturn();
  }

  private void logSet(String sessionId, String blockId, int setNumber, int completedReps, String statusValue) throws Exception {
    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":%d,"completedReps":%d,"status":"%s"}
                """.formatted(blockId, setNumber, completedReps, statusValue)))
        .andExpect(status().isCreated());
  }
}
