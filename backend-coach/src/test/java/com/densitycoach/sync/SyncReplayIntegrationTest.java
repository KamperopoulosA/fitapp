package com.densitycoach.sync;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:sync-replay-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class SyncReplayIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  @Test
  void bootstrapsAnAccountWithoutActiveSessionOrPreviousTarget() throws Exception {
    var snapshot = json.readTree(mvc.perform(get("/api/v1/sync/bootstrap")).andExpect(status().isOk())
        .andReturn().getResponse().getContentAsString());
    assertThat(snapshot.path("templates").size()).isGreaterThan(0);
    assertThat(snapshot.path("trainingProfile").isObject()).isTrue();
    assertThat(snapshot.path("recentHistory").size()).isZero();
  }

  @Test
  void replaysCustomRoutineMultipleSetsEditAndFinishAndRestoresMappingsOnRetry() throws Exception {
    var create = mutation("create", "CREATE_TEMPLATE", "local-template", templateBody());
    var start = mutation("start", "START_SESSION", "local-session", Map.of("templateId", "local-template"));
    var log1 = mutation("log1", "LOG_SET", "local-session", Map.of("blockId", "local-exercise", "setNumber", 1, "completedReps", 8, "status", "COMPLETED"));
    var log2 = mutation("log2", "LOG_SET", "local-session", Map.of("blockId", "local-exercise", "setNumber", 2, "completedReps", 8, "status", "COMPLETED"));
    var edit = mutation("edit", "UPDATE_SET", "local-session", Map.of("setLogId", "log1", "completedReps", 9, "status", "COMPLETED"));
    var finish = mutation("finish", "COMPLETE_SESSION", "local-session", Map.of("rpe", 7, "jointStress", "NONE", "energy", "NORMAL"));
    var batch = List.of(create, start, log1, log2, edit, finish);
    var result = replay(batch);
    assertThat(result.path("conflicts").size()).isZero();
    assertThat(result.path("results").size()).isEqualTo(6);
    result.path("results").forEach(item -> assertThat(item.path("status").asText()).isEqualTo("APPLIED"));
    var summary = result.path("results").get(5).path("response");
    assertThat(summary.path("totals").path("totalCompletedReps").asInt()).isEqualTo(17);
    assertThat(summary.path("setResults").size()).isEqualTo(2);
    var sessionId = result.path("results").get(1).path("serverEntityId").asText();
    assertThat(summary.path("sessionId").asText()).isEqualTo(sessionId);
    var retry = replay(batch);
    retry.path("results").forEach(item -> assertThat(item.path("status").asText()).isEqualTo("DUPLICATE"));
    assertThat(retry.path("mappings")).isEqualTo(result.path("mappings"));
    var official = json.readTree(mvc.perform(get("/api/v1/sessions/" + sessionId + "/summary")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    assertThat(official.path("setResults").size()).isEqualTo(2);
  }

  @Test
  void commitsEarlierMutationAndAllowsSameFailedMutationToRetryAfterConflictIsResolved() throws Exception {
    var created = replay(List.of(mutation("create", "CREATE_TEMPLATE", "local-template", templateBody())));
    var templateId = created.path("results").get(0).path("serverEntityId").asText();
    var firstStart = mutation("start-one", "START_SESSION", "session-one", Map.of("templateId", templateId));
    var secondStart = mutation("start-two", "START_SESSION", "session-two", Map.of("templateId", templateId));
    var result = replay(List.of(firstStart, secondStart));
    assertThat(result.path("results").get(0).path("status").asText()).isEqualTo("APPLIED");
    assertThat(result.path("results").get(1).path("status").asText()).isEqualTo("CONFLICT");
    var firstId = result.path("results").get(0).path("serverEntityId").asText();
    mvc.perform(post("/api/v1/sessions/" + firstId + "/cancel")).andExpect(status().isOk());
    var retry = replay(List.of(secondStart));
    assertThat(retry.path("results").get(0).path("status").asText()).isEqualTo("APPLIED");
  }

  @Test
  void validatesSyncPayloadAndPersistsReceiptLargerThanOldLimit() throws Exception {
    var invalid = replay(List.of(mutation("invalid", "CREATE_TEMPLATE", "bad", Map.of("name", ""))));
    assertThat(invalid.path("results").get(0).path("status").asText()).isEqualTo("FAILED");
    var body = new java.util.HashMap<>(templateBody());
    body.put("exercises", java.util.Collections.nCopies(20, ((List<?>) body.get("exercises")).get(0)));
    body.put("localExerciseIds", java.util.stream.IntStream.range(0, 20).mapToObj(i -> "exercise-" + i).toList());
    var mutation = mutation("large", "CREATE_TEMPLATE", "large-template", body);
    var result = replay(List.of(mutation));
    assertThat(result.path("results").get(0).path("status").asText()).isEqualTo("APPLIED");
    assertThat(result.path("results").get(0).path("response").toString().length()).isGreaterThan(4096);
    assertThat(replay(List.of(mutation)).path("results").get(0).path("status").asText()).isEqualTo("DUPLICATE");
  }

  private JsonNode replay(List<Map<String, Object>> mutations) throws Exception {
    return json.readTree(mvc.perform(post("/api/v1/sync/mutations").contentType(MediaType.APPLICATION_JSON)
        .content(json.writeValueAsString(Map.of("mutations", mutations))))
        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
  }

  private Map<String, Object> mutation(String id, String operation, String localId, Map<String, Object> body) {
    return Map.of("clientMutationId", id, "operation", operation, "localEntityId", localId, "body", body);
  }

  private Map<String, Object> templateBody() {
    return Map.of("name", "Offline Rows", "category", "PULL", "focus", "Practice", "intervalType", "EMOM",
        "estimatedDurationMinutes", 2, "workSeconds", 45, "restSeconds", 15,
        "localExerciseIds", List.of("local-exercise"), "exercises", List.of(Map.of(
            "name", "Row", "sets", 2, "targetValue", 8, "targetUnit", "REPS", "exerciseFamily", "Row", "variationName", "Row", "variationRank", 1)));
  }
}
