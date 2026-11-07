package com.densitycoach.sessions;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
class SetLoggingControllerTest {
  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private TrainingSessionRepository sessionRepository;

  @Test
  void logsCompletedSetForActiveSession() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":8,"status":"COMPLETED"}
                """.formatted(blockId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.blockId").value(blockId))
        .andExpect(jsonPath("$.setNumber").value(1))
        .andExpect(jsonPath("$.completedReps").value(8))
        .andExpect(jsonPath("$.status").value("COMPLETED"));
  }

  @Test
  void logsFailedAndSkippedSets() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":6,"status":"FAILED"}
                """.formatted(blockId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.completedReps").value(6))
        .andExpect(jsonPath("$.status").value("FAILED"));

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":2,"completedReps":3,"status":"SKIPPED"}
                """.formatted(blockId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.completedReps").value(0))
        .andExpect(jsonPath("$.status").value("SKIPPED"));
  }

  @Test
  void duplicateSetLogForSameBlockAndSetUpdatesExistingLog() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");
    var body = """
        {"blockId":"%s","setNumber":1,"completedReps":8,"status":"COMPLETED"}
        """.formatted(blockId);

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body))
        .andExpect(status().isCreated());

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":6,"status":"FAILED"}
                """.formatted(blockId)))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.completedReps").value(6))
        .andExpect(jsonPath("$.status").value("FAILED"));
  }

  @Test
  void updatesExistingSetLogWithPatch() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");
    var logged = mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":6,"status":"FAILED"}
                """.formatted(blockId)))
        .andExpect(status().isCreated())
        .andReturn();
    var setLogId = JsonTestValue.readString(logged, "id");

    mockMvc.perform(patch("/api/v1/sessions/{sessionId}/sets/{setLogId}", sessionId, setLogId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"completedReps\":8,\"status\":\"COMPLETED\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.completedReps").value(8))
        .andExpect(jsonPath("$.status").value("COMPLETED"));
  }

  @Test
  void rejectsInvalidSetLoggingRequests() throws Exception {
    var session = startSession("push-a");
    var sessionId = JsonTestValue.readString(session, "id");
    var blockId = JsonTestValue.readPointer(session, "/plannedSets/0/exerciseId");

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":0,"completedReps":8,"status":"COMPLETED"}
                """.formatted(blockId)))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.fieldErrors", hasSize(1)));

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", sessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":7,"status":"COMPLETED"}
                """.formatted(blockId)))
        .andExpect(status().isUnprocessableEntity())
        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
  }

  @Test
  void rejectsLoggingForCompletedOrCancelledSession() throws Exception {
    var completed = startSession("push-a");
    var completedSessionId = JsonTestValue.readString(completed, "id");
    var completedBlockId = JsonTestValue.readPointer(completed, "/plannedSets/0/exerciseId");
    var completedSession = sessionRepository.findById(UUID.fromString(completedSessionId)).orElseThrow();
    completedSession.complete(null, null, null);
    sessionRepository.save(completedSession);

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", completedSessionId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"%s","setNumber":1,"completedReps":8,"status":"COMPLETED"}
                """.formatted(completedBlockId)))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("CONFLICT"));

    var cancelled = new TrainingSession("manual-template", "Manual", com.densitycoach.templates.IntervalType.EMOM, null, completedSession.getUserId());
    cancelled.addPlannedSet(new PlannedSet("manual-block", "Manual Block", 1, 1, 5, com.densitycoach.templates.TargetUnit.REPS));
    cancelled.cancel();
    cancelled = sessionRepository.save(cancelled);

    mockMvc.perform(post("/api/v1/sessions/{sessionId}/sets", cancelled.getId())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"blockId":"manual-block","setNumber":1,"completedReps":5,"status":"COMPLETED"}
                """))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("CONFLICT"));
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
}
