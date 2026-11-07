package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {"density.auth.disabled=false", "spring.datasource.url=jdbc:h2:mem:strength-flow;MODE=PostgreSQL;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StrengthFlowIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  record Account(String token, String id) { }
  Account account() throws Exception {
    var result = call(post("/api/v1/auth/register"), Map.of("email", UUID.randomUUID() + "@test.com", "password", "StrengthTest123!", "displayName", "Trainer"), 200);
    return new Account(result.path("token").asText(), result.path("user").path("id").asText());
  }
  Map<String, Object> routine(Account user) {
    var p = new SetPrescription("custom:" + user.id() + ":bench", "barbell", "pronated", SetPrescription.LoadType.EXTERNAL,
        SetPrescription.SetRole.WORKING, SetPrescription.TargetKind.REP_RANGE, 6, 8, 20, 2.5, 90, SetPrescription.Strategy.DOUBLE_PROGRESSION);
    return Map.of("name", "Bench strength", "category", "PUSH", "focus", "Strength", "workoutMode", "STRENGTH", "intervalType", "DENSITY",
        "estimatedDurationMinutes", 30, "workSeconds", 60, "restSeconds", 90,
        "exercises", List.of(Map.of("name", "Bench", "sets", 2, "warmupSets", 1, "targetValue", 6, "targetUnit", "REPS", "prescription", p)));
  }
  JsonNode call(MockHttpServletRequestBuilder request, Object body, int expected) throws Exception {
    if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
    var text = mvc.perform(request).andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    return text.isBlank() ? json.nullNode() : json.readTree(text);
  }
  @Test void completesStrengthAppliesTypedTargetAndPreservesRoutineAndHistory() throws Exception {
    var a = account(); var auth = "Bearer " + a.token();
    var routine = call(post("/api/v1/templates").header("Authorization", auth), routine(a), 201);
    var session = call(post("/api/v1/sessions").header("Authorization", auth), Map.of("templateId", routine.path("id").asText()), 201);
    assertThat(session.path("workoutMode").asText()).isEqualTo("STRENGTH");
    assertThat(session.path("plannedSets").size()).isEqualTo(3);
    var id = session.path("id").asText(); var block = session.path("plannedSets").get(0).path("exerciseId").asText();
    for (int i = 1; i <= 3; i++) call(post("/api/v1/sessions/" + id + "/sets").header("Authorization", auth),
        Map.of("blockId", block, "setNumber", i, "completedReps", i == 1 ? 1 : 8, "loadKg", 20, "status", "COMPLETED", "rir", 2), 201);
    call(post("/api/v1/sessions/" + id + "/undo-set").header("Authorization", auth), Map.of("blockId", block, "setNumber", 2), 200);
    call(post("/api/v1/sessions/" + id + "/sets").header("Authorization", auth), Map.of("blockId", block, "setNumber", 2, "completedReps", 8, "loadKg", 20, "status", "COMPLETED"), 201);
    var summary = call(post("/api/v1/sessions/" + id + "/complete").header("Authorization", auth), Map.of("rpe", 7), 200);
    var target = summary.path("nextTarget"); var p = target.path("exerciseTargets").get(0).path("prescription");
    assertThat(p.path("loadKg").asDouble()).isEqualTo(22.5);
    assertThat(target.path("exerciseTargets").get(0).path("targetSets").asInt()).isEqualTo(2);
    var draft = call(post("/api/v1/sessions").header("Authorization", auth), Map.of("templateId", routine.path("id").asText(), "nextTargetId", target.path("id").asText()), 201);
    assertThat(draft.path("plannedSets").get(1).path("prescription").path("loadKg").asDouble()).isEqualTo(22.5);
    var original = call(get("/api/v1/templates/" + routine.path("id").asText()).header("Authorization", auth), null, 200);
    assertThat(original.path("exercises").get(0).path("prescription").path("loadKg").asDouble()).isEqualTo(20);
    var history = call(get("/api/v1/training/history").header("Authorization", auth), null, 200);
    assertThat(history.size()).isEqualTo(2);
  }
  @Test void rejectsCrossUserRoutineMutationAndOutboxOwnership() throws Exception {
    var a = account(); var b = account();
    var routine = call(post("/api/v1/templates").header("Authorization", "Bearer " + a.token()), routine(a), 201);
    call(get("/api/v1/templates/" + routine.path("id").asText()).header("Authorization", "Bearer " + b.token()), null, 404);
    var batch = Map.of("mutations", List.of(Map.of("clientMutationId", "cross-" + UUID.randomUUID(), "operation", "START_SESSION", "ownerUserId", a.id(), "schemaVersion", 2,
        "body", Map.of("templateId", "push-a"))));
    var response = call(post("/api/v1/sync/mutations").header("Authorization", "Bearer " + b.token()), batch, 200);
    assertThat(response.path("results").get(0).path("status").asText()).isEqualTo("CONFLICT");
    assertThat(call(get("/api/v1/training/history").header("Authorization", "Bearer " + b.token()), null, 200).size()).isZero();
  }

  @Test void substitutionAndRoutineEditsNeverRewritePerformedSets() throws Exception {
    var a = account(); var auth = "Bearer " + a.token();
    var template = call(post("/api/v1/templates").header("Authorization", auth), routine(a), 201);
    var started = call(post("/api/v1/sessions").header("Authorization", auth), Map.of("templateId", template.path("id").asText()), 201);
    var id = started.path("id").asText(); var block = started.path("plannedSets").get(0).path("exerciseId").asText();
    call(post("/api/v1/sessions/" + id + "/sets").header("Authorization", auth),
        Map.of("blockId", block, "setNumber", 1, "completedReps", 4, "loadKg", 10, "status", "COMPLETED"), 201);
    var p = new SetPrescription("custom:" + a.id() + ":dumbbell", "dumbbells", "neutral", SetPrescription.LoadType.EXTERNAL,
        SetPrescription.SetRole.WORKING, SetPrescription.TargetKind.REP_RANGE, 6, 8, 10, 1, 60, SetPrescription.Strategy.DOUBLE_PROGRESSION);
    var changed = call(post("/api/v1/sessions/" + id + "/substitute").header("Authorization", auth),
        Map.of("blockId", block, "replacementBlockId", "replacement", "name", "DB bench", "prescription", p), 200);
    assertThat(changed.path("setLogs").get(0).path("completedReps").asInt()).isEqualTo(4);
    assertThat(changed.path("plannedSets").get(0).path("prescription").path("exerciseIdentity").asText()).endsWith(":bench");
    assertThat(changed.path("plannedSets").get(1).path("exerciseId").asText()).isEqualTo("replacement");
    var edit = new HashMap<>(routine(a)); edit.put("name", "Renamed routine");
    call(patch("/api/v1/templates/" + template.path("id").asText()).header("Authorization", auth), edit, 200);
    var snapshot = call(get("/api/v1/sessions/" + id).header("Authorization", auth), null, 200);
    assertThat(snapshot.path("templateName").asText()).isEqualTo("Bench strength");
    assertThat(snapshot.path("plannedSets").get(0).path("exerciseId").asText()).isEqualTo(block);
  }

  @Test void delayedReplayKeepsWorkoutDateAndDuplicateCompletionIsStable() throws Exception {
    var a = account(); var auth = "Bearer " + a.token();
    var template = call(post("/api/v1/templates").header("Authorization", auth), routine(a), 201);
    var block = template.path("exercises").get(0).path("id").asText();
    var began = java.time.Instant.now().minusSeconds(3 * 86400).truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
    var finished = began.plusSeconds(1800); var prefix = UUID.randomUUID().toString();
    var mutations = List.of(
        Map.of("clientMutationId", prefix + "-start", "operation", "START_SESSION", "localEntityId", "offline-session", "createdAt", began.toString(), "body", Map.of("templateId", template.path("id").asText())),
        Map.of("clientMutationId", prefix + "-log", "operation", "LOG_SET", "localEntityId", "offline-session", "body", Map.of("blockId", block, "setNumber", 2, "completedReps", 8, "loadKg", 20, "status", "COMPLETED")),
        Map.of("clientMutationId", prefix + "-finish", "operation", "COMPLETE_SESSION", "localEntityId", "offline-session", "createdAt", finished.toString(), "body", Map.of("rpe", 7)));
    var batch = Map.of("mutations", mutations);
    var first = call(post("/api/v1/sync/mutations").header("Authorization", auth), batch, 200);
    assertThat(first.path("conflicts").size()).isZero();
    assertThat(first.path("results").get(2).path("status").asText()).isEqualTo("APPLIED");
    var id = first.path("results").get(0).path("serverEntityId").asText();
    var session = call(get("/api/v1/sessions/" + id).header("Authorization", auth), null, 200);
    assertThat(session.path("startedAt").asText()).isEqualTo(began.toString());
    assertThat(session.path("completedAt").asText()).isEqualTo(finished.toString());
    var replay = call(post("/api/v1/sync/mutations").header("Authorization", auth), batch, 200);
    assertThat(replay.path("results").get(2).path("status").asText()).isEqualTo("DUPLICATE");
    assertThat(replay.path("results").get(2).path("serverEntityId")).isEqualTo(first.path("results").get(2).path("serverEntityId"));
  }

  @Test void settingsAreOwnedAndDriveScheduledWorkoutRecommendation() throws Exception {
    var a = account(); var b = account(); var auth = "Bearer " + a.token();
    var settings = json.convertValue(TrainingSettingsDto.defaults(), new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() { });
    var today = java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString();
    settings.put("schedule", List.of(Map.of("date", today, "templateId", "push-a")));
    settings.put("weeklyGoal", 4); settings.put("loadUnit", "lb");
    var saved = call(put("/api/v1/training/settings").header("Authorization", auth), settings, 200);
    assertThat(saved.path("schedule").size()).isEqualTo(1);
    assertThat(call(get("/api/v1/training/settings").header("Authorization", "Bearer " + b.token()), null, 200).path("loadUnit").asText()).isEqualTo("kg");
    var dash = call(get("/api/v1/training/dashboard").header("Authorization", auth), null, 200);
    assertThat(dash.path("todayTemplateId").asText()).isEqualTo("push-a");
    assertThat(dash.path("scheduledDue").asInt()).isEqualTo(1);
    settings.put("timezone", "Invalid/Zone");
    call(put("/api/v1/training/settings").header("Authorization", auth), settings, 422);
  }
}
