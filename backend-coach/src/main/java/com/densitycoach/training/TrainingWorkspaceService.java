package com.densitycoach.training;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.ValidationException;
import com.densitycoach.sessions.*;
import com.densitycoach.templates.WorkoutTemplateService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class TrainingWorkspaceService {
  private final TrainingWorkspaceRepository repository;
  private final TrainingSessionRepository sessions;
  private final WorkoutTemplateService templates;
  private final CurrentUser currentUser;
  private final ObjectMapper json;
  private final WeeklyScheduleService weeklySchedule;
  public TrainingWorkspaceService(TrainingWorkspaceRepository repository, TrainingSessionRepository sessions,
      WorkoutTemplateService templates, CurrentUser currentUser, ObjectMapper json, WeeklyScheduleService weeklySchedule) {
    this.repository = repository; this.sessions = sessions; this.templates = templates; this.currentUser = currentUser; this.json = json;
    this.weeklySchedule = weeklySchedule;
  }
  public TrainingSettingsDto settings() {
    return repository.findById(currentUser.id()).map(row -> decode(row.getSettingsJson()).withVersion(row.getVersion() + 1)).orElse(TrainingSettingsDto.defaults());
  }
  @Transactional public TrainingSettingsDto update(TrainingSettingsDto requested) {
    try { ZoneId.of(requested.timezone()); LocalTime.parse(requested.reminderTime()); LocalTime.parse(requested.quietStart()); LocalTime.parse(requested.quietEnd()); }
    catch (DateTimeException e) { throw new ValidationException("Check timezone and reminder times"); }
    if (!Set.of("kg", "lb").contains(requested.loadUnit()) || requested.schedule().size() > 120) throw new ValidationException("Invalid training settings");
    var current = settings();
    if (requested.expectedVersion() != null && requested.expectedVersion() != current.version()) throw new com.densitycoach.common.errors.ConflictException("Training preferences changed on another device");
    weeklySchedule.validatePattern(requested);
    var today = LocalDate.now(ZoneId.of(current.timezone()));
    requested.schedule().stream().filter(s -> !s.date().isBefore(today)).forEach(s -> templates.getTemplateEntity(s.templateId()));
    // Preserve historical scheduling decisions. Updates only replace today/future entries.
    var schedule = new ArrayList<>(current.schedule().stream().filter(s -> s.date().isBefore(today)).toList());
    requested.schedule().stream().filter(s -> !s.date().isBefore(today)).distinct().forEach(schedule::add);
    var next = new TrainingSettingsDto(requested.timezone(), requested.loadUnit(), requested.weeklyGoal(), requested.onboardingComplete(),
        List.copyOf(schedule), requested.remindersEnabled(), requested.reminderTime(), requested.quietStart(), requested.quietEnd(),
        current.challengeStarted(), current.challengePausedAt(), current.challengePausedDays(), current.challengePauses(), current.challengeGoal(),
        requested.weeklyPattern() == null ? current.weeklyPattern() : List.copyOf(requested.weeklyPattern()),
        requested.scheduleExceptions() == null ? current.scheduleExceptions() : List.copyOf(requested.scheduleExceptions()), null, current.version(), requested.weeklyEffectiveFrom());
    weeklySchedule.record(current, next);
    return save(next);
  }
  @Transactional public TrainingSettingsDto challenge(String action) {
    var s = settings(); var today = LocalDate.now(ZoneId.of(s.timezone()));
    return switch (action) {
      case "JOIN" -> s.challengeStarted() == null ? save(s.withChallenge(today, null, 0)) : s;
      case "PAUSE" -> s.challengeStarted() != null && s.challengePausedAt() == null ? save(s.withChallenge(s.challengeStarted(), today, s.challengePausedDays())) : s;
      case "RESUME" -> s.challengePausedAt() == null ? s : save(s.withChallenge(s.challengeStarted(), null,
          s.challengePausedDays() + (int) java.time.temporal.ChronoUnit.DAYS.between(s.challengePausedAt(), today)));
      case "LEAVE" -> save(s.withChallenge(null, null, 0));
      default -> throw new ValidationException("Unknown challenge action");
    };
  }
  private TrainingSettingsDto save(TrainingSettingsDto settings) {
    var row = repository.findById(currentUser.id()).orElseGet(() -> new TrainingWorkspace(currentUser.id(), "{}"));
    try { row.setSettingsJson(json.writeValueAsString(settings)); }
    catch (JsonProcessingException e) { throw new IllegalStateException("Cannot save settings", e); }
    repository.saveAndFlush(row); return settings.withVersion(row.getVersion() + 1);
  }
  private TrainingSettingsDto decode(String value) {
    try { return json.readValue(value, TrainingSettingsDto.class); }
    catch (JsonProcessingException e) { throw new IllegalStateException("Cannot read settings", e); }
  }
  private List<TrainingSession> completed() {
    return sessions.findAllByUserIdAndStatusOrderByStartedAtDesc(currentUser.id(), SessionStatus.COMPLETED, Pageable.unpaged()).getContent();
  }
  public record PreviousSet(String comparisonKey, Double loadKg, int reps, Instant date, int setNumber, Integer rir) { }
  public List<PreviousSet> history() {
    return completed().stream().flatMap(s -> s.getSetLogs().stream().filter(log -> working(log) && log.getStatus() == SetLogStatus.COMPLETED)
        .map(log -> new PreviousSet(log.getPlannedSet().getPrescription().comparisonKey(), log.getLoadKg(), log.getCompletedValue(),
            s.getCompletedAt(), workingOrdinal(s, log), log.getRir()))).limit(500).toList();
  }
  private int workingOrdinal(TrainingSession session, SetLog log) {
    return session.getPlannedSets().stream().filter(p -> p.getExerciseId().equals(log.getPlannedSet().getExerciseId()) && p.getPrescription() != null && p.getPrescription().setRole() == SetPrescription.SetRole.WORKING)
        .sorted(java.util.Comparator.comparingInt(PlannedSet::getSetNumber)).toList().indexOf(log.getPlannedSet()) + 1;
  }
  private boolean working(SetLog log) { return log.getPlannedSet().getPrescription() != null && log.getPlannedSet().getPrescription().setRole() == SetPrescription.SetRole.WORKING; }
  public record TrendPoint(Instant date, int reps, int seconds, double volumeKg, double heaviestKg) { }
  public record RepetitionRecord(double loadKg, int reps) { }
  public record ExerciseTrend(String comparisonKey, String name, String loadType, String targetKind, List<TrendPoint> points,
      List<RepetitionRecord> mostRepsAtLoad, int longestHoldSeconds) { }
  public List<ExerciseTrend> trends() {
    var points = new LinkedHashMap<String, List<TrendPoint>>(); var prescriptions = new HashMap<String, SetPrescription>(); var names = new HashMap<String, String>();
    var repRecords = new HashMap<String, Map<Double, Integer>>(); var holdRecords = new HashMap<String, Integer>();
    for (var s : completed()) {
      var grouped = s.getSetLogs().stream().filter(log -> working(log) && log.getStatus() == SetLogStatus.COMPLETED)
          .collect(java.util.stream.Collectors.groupingBy(log -> log.getPlannedSet().getPrescription().comparisonKey()));
      grouped.forEach((key, logs) -> {
        var p = logs.get(0).getPlannedSet().getPrescription(); prescriptions.put(key, p); names.put(key, logs.get(0).getPlannedSet().getExerciseName());
        boolean timed = p.targetKind() == SetPrescription.TargetKind.DURATION;
        if (timed) holdRecords.merge(key, logs.stream().mapToInt(SetLog::getCompletedValue).max().orElse(0), Math::max);
        else logs.stream().filter(l -> p.loadType() == SetPrescription.LoadType.BODYWEIGHT || l.getLoadKg() != null)
            .forEach(l -> repRecords.computeIfAbsent(key, k -> new TreeMap<>()).merge(
                p.loadType() == SetPrescription.LoadType.BODYWEIGHT ? 0.0 : l.getLoadKg(), l.getCompletedValue(), Math::max));
        double volume = p.loadType() != SetPrescription.LoadType.EXTERNAL || timed ? 0 : logs.stream().mapToDouble(l -> l.getCompletedValue() * (l.getLoadKg() == null ? 0 : l.getLoadKg())).sum();
        var point = new TrendPoint(s.getCompletedAt(), timed ? 0 : logs.stream().mapToInt(SetLog::getCompletedValue).sum(),
            timed ? logs.stream().mapToInt(SetLog::getCompletedValue).sum() : 0, volume,
            p.loadType() == SetPrescription.LoadType.EXTERNAL ? logs.stream().map(SetLog::getLoadKg).filter(Objects::nonNull).mapToDouble(Double::doubleValue).max().orElse(0) : 0);
        points.computeIfAbsent(key, k -> new ArrayList<>()).add(point);
      });
    }
    return points.entrySet().stream().map(e -> new ExerciseTrend(e.getKey(), names.get(e.getKey()), prescriptions.get(e.getKey()).loadType().name(), prescriptions.get(e.getKey()).targetKind().name(), List.copyOf(e.getValue()),
        repRecords.getOrDefault(e.getKey(), Map.of()).entrySet().stream().map(r -> new RepetitionRecord(r.getKey(), r.getValue())).toList(),
        holdRecords.getOrDefault(e.getKey(), 0))).toList();
  }
  public record Dashboard(String todayTemplateId, int completedThisWeek, int weeklyGoal, int scheduledDue, int scheduledCompleted,
      List<String> achievements, int challengeWeek, boolean challengePaused, int challengeWeeksCompleted) { }
  @Transactional public Dashboard dashboard() {
    var prefs = settings(); var zone = ZoneId.of(prefs.timezone()); var today = LocalDate.now(zone);
    var monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)); var all = completed();
    var thisWeek = all.stream().filter(s -> !s.getCompletedAt().atZone(zone).toLocalDate().isBefore(monday)
        && !s.getCompletedAt().atZone(zone).toLocalDate().isAfter(today)).toList();
    var due = prefs.schedule().stream().filter(s -> !s.date().isBefore(monday) && !s.date().isAfter(today)).toList();
    var matchedSessions = new HashSet<UUID>(); int matched = 0;
    for (var planned : due) {
      var match = thisWeek.stream().filter(s -> !matchedSessions.contains(s.getId()) && s.getTemplateId().equals(planned.templateId())
          && s.getCompletedAt().atZone(zone).toLocalDate().equals(planned.date())).findFirst();
      if (match.isPresent()) { matched++; matchedSessions.add(match.get().getId()); }
    }
    var achievements = new ArrayList<String>(); if (!all.isEmpty()) achievements.add("First workout"); if (all.size() >= 10) achievements.add("Ten workouts");
    if (thisWeek.size() >= prefs.weeklyGoal()) achievements.add("Weekly goal completed");
    int week = 0, won = 0;
    if (prefs.challengeStarted() != null) {
      var challengeToday = prefs.challengePausedAt() == null ? today : prefs.challengePausedAt();
      week = Math.min(4, Math.max(1, (int) java.time.temporal.ChronoUnit.DAYS.between(prefs.challengeStarted(), prefs.effectiveChallengeDay(challengeToday)) / 7 + 1));
      for (int i = 0; i < 4; i++) {
        var begin = prefs.challengeStarted().plusWeeks(i); var end = begin.plusWeeks(1);
        long count = all.stream().filter(s -> { var actual = s.getCompletedAt().atZone(zone).toLocalDate();
          var date = prefs.effectiveChallengeDay(actual); return !prefs.challengePausedOn(actual) && !date.isBefore(begin) && date.isBefore(end); }).count();
        if (count >= (prefs.challengeGoal() > 0 ? prefs.challengeGoal() : prefs.weeklyGoal())) won++;
      }
    }
    var recommended = prefs.schedule().stream().filter(s -> s.date().equals(today)).filter(s -> all.stream().noneMatch(done -> done.getTemplateId().equals(s.templateId()) && done.getCompletedAt().atZone(zone).toLocalDate().equals(today)))
        .map(TrainingSettingsDto.ScheduledWorkout::templateId).findFirst().orElse(null);
    if (prefs.weeklyPattern() != null && !prefs.weeklyPattern().isEmpty()) {
      var occurrences = weeklySchedule.range(prefs, monday, today);
      var scheduled = occurrences.stream().filter(o -> !o.restDay() && !o.skipped()).toList();
      recommended = occurrences.stream().filter(o -> o.date().equals(today) && !o.restDay() && !o.skipped() && !o.completed()).map(WeeklyScheduleService.OccurrenceDto::templateId).findFirst().orElse(null);
      matched = (int) scheduled.stream().filter(WeeklyScheduleService.OccurrenceDto::completed).count();
      return new Dashboard(recommended, thisWeek.size(), prefs.weeklyGoal(), scheduled.size(), matched, achievements, week, prefs.challengePausedAt() != null, won);
    }
    return new Dashboard(recommended, thisWeek.size(), prefs.weeklyGoal(), due.size(), matched, achievements, week, prefs.challengePausedAt() != null, won);
  }
  @Transactional public List<WeeklyScheduleService.OccurrenceDto> schedule(LocalDate from, LocalDate to) { return weeklySchedule.range(settings(), from, to); }
}
