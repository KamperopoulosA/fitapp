package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import com.fasterxml.jackson.databind.*;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties = {"density.auth.disabled=false", "spring.datasource.url=jdbc:h2:mem:mobile-contracts;MODE=PostgreSQL;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc @ActiveProfiles("test")
class MobileContractsIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  record Account(String id, String authorization) { }
  Account account() throws Exception {
    var a = call(post("/api/v1/auth/register"), Map.of("email", UUID.randomUUID()+"@test.com", "password", "StrengthTest123!", "displayName", "Mobile tester"), 200);
    return new Account(a.path("user").path("id").asText(), "Bearer " + a.path("token").asText());
  }
  JsonNode call(MockHttpServletRequestBuilder request, Object body, int expected) throws Exception {
    if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
    var response = mvc.perform(request).andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    return response.isBlank() ? json.nullNode() : json.readTree(response);
  }
  SetPrescription prescription(Account a, double load) {
    return new SetPrescription("custom:" + a.id() + ":bench", "barbell", "pronated", SetPrescription.LoadType.EXTERNAL,
      SetPrescription.SetRole.WORKING, SetPrescription.TargetKind.REP_RANGE, 6, 8, load, 2.5, 0, SetPrescription.Strategy.DOUBLE_PROGRESSION);
  }
  Map<String, Object> routine(Account a, String revision, double load) {
    var p = prescription(a, load);
    return Map.of("name", "Revision bench", "category", "PUSH", "focus", "Strength", "workoutMode", "STRENGTH", "intervalType", "DENSITY",
      "estimatedDurationMinutes", 30, "workSeconds", 60, "restSeconds", 0, "routineRevisionId", revision,
      "exercises", List.of(Map.of("entryId", "stable-bench", "name", "Bench", "sets", 2, "warmupSets", 1, "targetValue", 6, "targetUnit", "REPS", "prescription", p,
        "setPlans", List.of(new SetPlan("warm", p.withRole(SetPrescription.SetRole.WARMUP).withTarget(4, 4, load / 2), null),
          new SetPlan("work1", p, 2), new SetPlan("work2", p, 2), new SetPlan("backoff", p.withRole(SetPrescription.SetRole.BACKOFF).withTarget(10, 10, load * .75), null)))));
  }
  @Test void historicalRevisionWinsEvenWhenRoutineUpdateReplaysBeforeSession() throws Exception {
    var a = account(); var rev1 = UUID.randomUUID().toString(); var rev2 = UUID.randomUUID().toString();
    var template = call(post("/api/v1/templates").header("Authorization", a.authorization()), routine(a, rev1, 20), 201);
    var update = new HashMap<>(routine(a, rev2, 30)); update.put("expectedVersion", template.path("version").asLong());
    var edited = call(patch("/api/v1/templates/" + template.path("id").asText()).header("Authorization", a.authorization()), update, 200);
    assertThat(edited.path("blocks").get(0).path("id").asText()).isEqualTo("stable-bench");
    var prefix = UUID.randomUUID().toString(); var mutations = new ArrayList<Map<String, Object>>();
    mutations.add(Map.of("clientMutationId", prefix+"start", "operation", "START_SESSION", "schemaVersion", 3, "ownerUserId", a.id(), "localEntityId", "offline", "body", Map.of("templateId", template.path("id").asText(), "routineRevisionId", rev1)));
    for (int n = 1; n <= 4; n++) mutations.add(Map.of("clientMutationId", prefix+"log"+n, "operation", "LOG_SET", "schemaVersion", 3, "localEntityId", "offline", "dependsOn", List.of(n == 1 ? prefix+"start" : prefix+"log"+(n-1)),
      "body", Map.of("blockId", "stable-bench", "setNumber", n, "completedReps", n == 1 ? 4 : n == 4 ? 10 : 8, "loadKg", n == 1 ? 10 : n == 4 ? 15 : 20, "status", "COMPLETED")));
    mutations.add(Map.of("clientMutationId", prefix+"finish", "operation", "COMPLETE_SESSION", "schemaVersion", 3, "localEntityId", "offline", "dependsOn", List.of(prefix+"log4"), "body", Map.of("rpe", 7)));
    var batch = Map.of("mutations", mutations);
    var result = call(post("/api/v1/sync/mutations").header("Authorization", a.authorization()), batch, 200);
    assertThat(result.path("results").get(5).path("status").asText()).isEqualTo("APPLIED");
    var item = result.path("results").get(5).path("response").path("nextTarget").path("exerciseTargets").get(0);
    assertThat(item.path("prescription").path("loadKg").asDouble()).isEqualTo(22.5);
    assertThat(item.path("setPlans").size()).isEqualTo(2);
    var id = result.path("results").get(0).path("serverEntityId").asText();
    var session = call(get("/api/v1/sessions/" + id).header("Authorization", a.authorization()), null, 200);
    assertThat(session.path("routineRevisionId").asText()).isEqualTo(rev1);
    assertThat(session.path("plannedSets").get(1).path("prescription").path("loadKg").asDouble()).isEqualTo(20);
    var history = call(get("/api/v1/training/history").header("Authorization", a.authorization()), null, 200);
    assertThat(history.size()).isEqualTo(2); assertThat(history.get(0).path("setNumber").asInt()).isBetween(1, 2);
    var duplicate = call(post("/api/v1/sync/mutations").header("Authorization", a.authorization()), batch, 200);
    assertThat(duplicate.path("results").get(5).path("status").asText()).isEqualTo("DUPLICATE");
  }
  @Test void customExerciseIdentityAndOwnershipSurviveRenameAndArchive() throws Exception {
    var a = account(); var b = account(); var id = "custom:"+a.id()+":"+UUID.randomUUID();
    var body = new HashMap<String, Object>(Map.of("id", id, "name", "Custom press", "movementFamily", "press", "equipment", "barbell", "muscles", "chest", "instructions", "Controlled movement", "loadCapable", true));
    var created = call(post("/api/v1/custom-exercises").header("Authorization", a.authorization()), body, 200);
    call(get("/api/v1/exercises/" + id).header("Authorization", b.authorization()), null, 404);
    body.put("name", "Renamed custom press"); body.put("archived", true); body.put("expectedVersion", created.path("version").asLong());
    var archived = call(patch("/api/v1/custom-exercises/"+id).header("Authorization", a.authorization()), body, 200);
    assertThat(archived.path("id").asText()).isEqualTo(id); assertThat(archived.path("archived").asBoolean()).isTrue();
    call(get("/api/v1/exercises/"+id).header("Authorization", a.authorization()), null, 200);
    call(patch("/api/v1/custom-exercises/"+id).header("Authorization", b.authorization()), body, 404);
  }
  @Test void weeklyScheduleVersionsExceptionsAndTimezoneSnapshotsAreOwned() throws Exception {
    var a = account(); var b = account(); var today = LocalDate.now(ZoneId.of("Europe/Athens"));
    var settings = json.convertValue(TrainingSettingsDto.defaults(), new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() { });
    settings.put("timezone", "Europe/Athens"); settings.put("expectedVersion", 0);
    settings.put("weeklyPattern", List.of(Map.of("dayOfWeek", today.getDayOfWeek().getValue(), "templateId", "push-a")));
    settings.put("weeklyEffectiveFrom", today.toString());
    var saved = call(put("/api/v1/training/settings").header("Authorization", a.authorization()), settings, 200);
    assertThat(saved.path("version").asLong()).isEqualTo(1);
    var path = "/api/v1/training/schedule?from="+today+"&to="+today.plusDays(1);
    var schedule = call(get(path).header("Authorization", a.authorization()), null, 200);
    assertThat(schedule.get(0).path("templateId").asText()).isEqualTo("push-a");
    assertThat(schedule.get(1).path("restDay").asBoolean()).isTrue();
    assertThat(schedule.get(0).path("timezone").asText()).isEqualTo("Europe/Athens");
    var other = call(get(path).header("Authorization", b.authorization()), null, 200);
    assertThat(other.get(0).path("restDay").asBoolean()).isTrue();
    settings.put("scheduleExceptions", List.of(Map.of("date", today.toString(), "templateId", "push-a", "skipped", true)));
    call(put("/api/v1/training/settings").header("Authorization", a.authorization()), settings, 409);
    settings.put("expectedVersion", 1);
    call(put("/api/v1/training/settings").header("Authorization", a.authorization()), settings, 200);
    assertThat(call(get(path).header("Authorization", a.authorization()), null, 200).get(0).path("skipped").asBoolean()).isTrue();
  }
  @Test void missingDependencyDoesNotStartAWorkout() throws Exception {
    var a = account(); var result = call(post("/api/v1/sync/mutations").header("Authorization", a.authorization()), Map.of("mutations", List.of(Map.of("clientMutationId", UUID.randomUUID().toString(), "operation", "START_SESSION", "schemaVersion", 3,
      "ownerUserId", a.id(), "dependsOn", List.of("missing-revision"), "body", Map.of("templateId", "push-a")))), 200);
    assertThat(result.path("results").get(0).path("status").asText()).isEqualTo("CONFLICT");
    call(get("/api/v1/sessions/active").header("Authorization", a.authorization()), null, 404);
  }
}
