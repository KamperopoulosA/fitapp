package com.densitycoach.training;

import java.time.LocalDate;
import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record TrainingSettingsDto(
    @NotBlank String timezone, @NotBlank String loadUnit, @Min(1) @Max(7) int weeklyGoal,
    boolean onboardingComplete, @NotNull List<@Valid ScheduledWorkout> schedule,
    boolean remindersEnabled, @NotBlank String reminderTime, @NotBlank String quietStart, @NotBlank String quietEnd,
    LocalDate challengeStarted, LocalDate challengePausedAt, int challengePausedDays,
    List<ChallengePause> challengePauses, int challengeGoal,
    List<@Valid WeeklyDay> weeklyPattern, List<@Valid ScheduleException> scheduleExceptions,
    Long expectedVersion, long version, LocalDate weeklyEffectiveFrom
) {
  public record WeeklyDay(@Min(1) @Max(7) int dayOfWeek, String templateId) { }
  public record ScheduleException(@NotNull LocalDate date, String templateId, boolean skipped) { }
  public TrainingSettingsDto(String timezone, String loadUnit, int weeklyGoal, boolean onboardingComplete, List<ScheduledWorkout> schedule,
      boolean remindersEnabled, String reminderTime, String quietStart, String quietEnd, LocalDate challengeStarted,
      LocalDate challengePausedAt, int challengePausedDays, List<ChallengePause> challengePauses, int challengeGoal) {
    this(timezone, loadUnit, weeklyGoal, onboardingComplete, schedule, remindersEnabled, reminderTime, quietStart, quietEnd,
      challengeStarted, challengePausedAt, challengePausedDays, challengePauses, challengeGoal, null, null, null, 0, null);
  }
  public record ChallengePause(LocalDate start, LocalDate end) { }
  public TrainingSettingsDto { challengePauses = challengePauses == null ? List.of() : List.copyOf(challengePauses); }
  public record ScheduledWorkout(@NotNull LocalDate date, @NotBlank String templateId) { }
  public static TrainingSettingsDto defaults() {
    return new TrainingSettingsDto("UTC", "kg", 3, false, List.of(), false, "18:00", "22:00", "08:00", null, null, 0, List.of(), 0);
  }
  public TrainingSettingsDto withChallenge(LocalDate started, LocalDate paused, int pausedDays) {
    var pauses = new java.util.ArrayList<>(challengePauses);
    if (challengePausedAt != null && paused == null && started != null) pauses.add(new ChallengePause(challengePausedAt,
        challengePausedAt.plusDays(pausedDays - challengePausedDays)));
    if (started == null || challengeStarted == null) pauses.clear();
    return new TrainingSettingsDto(timezone, loadUnit, weeklyGoal, onboardingComplete, schedule, remindersEnabled,
        reminderTime, quietStart, quietEnd, started, paused, pausedDays, pauses,
        started == null ? 0 : challengeStarted == null ? weeklyGoal : challengeGoal,
        weeklyPattern, scheduleExceptions, null, version, weeklyEffectiveFrom);
  }
  public TrainingSettingsDto withVersion(long value) {
    return new TrainingSettingsDto(timezone, loadUnit, weeklyGoal, onboardingComplete, schedule, remindersEnabled, reminderTime, quietStart, quietEnd,
      challengeStarted, challengePausedAt, challengePausedDays, challengePauses, challengeGoal, weeklyPattern, scheduleExceptions, null, value, weeklyEffectiveFrom);
  }
  public LocalDate effectiveChallengeDay(LocalDate date) {
    long paused = challengePauses.stream().mapToLong(p -> date.isAfter(p.start())
        ? java.time.temporal.ChronoUnit.DAYS.between(p.start(), date.isBefore(p.end()) ? date : p.end()) : 0).sum();
    return date.minusDays(paused);
  }
  public boolean challengePausedOn(LocalDate date) {
    return challengePausedAt != null && !date.isBefore(challengePausedAt)
        || challengePauses.stream().anyMatch(p -> !date.isBefore(p.start()) && date.isBefore(p.end()));
  }
}
