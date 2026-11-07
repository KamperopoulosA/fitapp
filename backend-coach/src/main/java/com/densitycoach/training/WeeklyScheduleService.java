package com.densitycoach.training;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.ValidationException;
import com.densitycoach.sessions.*;
import com.densitycoach.templates.WorkoutTemplateService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.*;
import java.util.*;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WeeklyScheduleService {
  private final ScheduleRevisionRepository revisions;
  private final ScheduleOccurrenceRepository occurrences;
  private final TrainingSessionRepository sessions;
  private final CurrentUser user;
  private final ObjectMapper json;
  private final WorkoutTemplateService templates;
  public WeeklyScheduleService(ScheduleRevisionRepository revisions, ScheduleOccurrenceRepository occurrences, TrainingSessionRepository sessions,
      CurrentUser user, ObjectMapper json, WorkoutTemplateService templates) {
    this.revisions = revisions; this.occurrences = occurrences; this.sessions = sessions; this.user = user; this.json = json; this.templates = templates;
  }
  public void record(TrainingSettingsDto current, TrainingSettingsDto next) {
    var changed = !Objects.equals(current.weeklyPattern(), next.weeklyPattern()) || !Objects.equals(current.scheduleExceptions(), next.scheduleExceptions())
        || !current.timezone().equals(next.timezone()) || !current.schedule().equals(next.schedule());
    if (!changed) return;
    var from = next.weeklyEffectiveFrom() == null ? LocalDate.now(ZoneId.of(next.timezone())) : next.weeklyEffectiveFrom();
    if (from.isBefore(LocalDate.now().minusYears(1)) || from.isAfter(LocalDate.now().plusYears(1))) throw new ValidationException("Schedule effective date is out of range");
    try { revisions.save(new ScheduleRevision(user.id(), from, json.writeValueAsString(next))); }
    catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException("Cannot preserve schedule", e); }
  }
  public record OccurrenceDto(String id, LocalDate date, String timezone, String templateId, boolean restDay, boolean skipped, boolean completed) { }
  @Transactional public List<OccurrenceDto> range(TrainingSettingsDto fallback, LocalDate from, LocalDate to) {
    if (from.isAfter(to) || java.time.temporal.ChronoUnit.DAYS.between(from, to) > 366) throw new ValidationException("Choose a schedule range of up to 366 days");
    var versions = revisions.findAllByUserIdOrderByCreatedAtAsc(user.id());
    var completed = sessions.findAllByUserIdAndStatusOrderByStartedAtDesc(user.id(), SessionStatus.COMPLETED, Pageable.unpaged()).getContent();
    var result = new ArrayList<OccurrenceDto>();
    for (var date = from; !date.isAfter(to); date = date.plusDays(1)) {
      var prefs = versions.isEmpty() ? fallback : TrainingSettingsDto.defaults();
      for (var version : versions) if (!version.getEffectiveFrom().isAfter(date)) {
        try { prefs = json.readValue(version.getSettingsJson(), TrainingSettingsDto.class); }
        catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException("Cannot read schedule", e); }
      }
      String templateId = null; boolean skipped = false;
      for (var day : prefs.weeklyPattern() == null ? List.<TrainingSettingsDto.WeeklyDay>of() : prefs.weeklyPattern()) if (day.dayOfWeek() == date.getDayOfWeek().getValue()) templateId = day.templateId();
      for (var dated : prefs.schedule()) if (dated.date().equals(date)) templateId = dated.templateId();
      for (var exception : prefs.scheduleExceptions() == null ? List.<TrainingSettingsDto.ScheduleException>of() : prefs.scheduleExceptions()) if (exception.date().equals(date)) { templateId = exception.templateId(); skipped = exception.skipped(); }
      var id = user.id() + ":" + date;
      var existing = occurrences.findById(id).orElse(null);
      var today = LocalDate.now(ZoneId.of(prefs.timezone()));
      boolean explicitlyCompleted = completed.stream().anyMatch(s -> id.equals(s.getScheduleOccurrenceId()));
      var occurrence = existing != null && (date.isBefore(today) || explicitlyCompleted) ? existing
          : new ScheduleOccurrence(user.id(), date, prefs.timezone(), templateId, skipped);
      occurrences.save(occurrence);
      boolean done = explicitlyCompleted || completed.stream().anyMatch(s -> s.getScheduleOccurrenceId() == null && Objects.equals(s.getTemplateId(), occurrence.getTemplateId())
          && s.getCompletedAt().atZone(ZoneId.of(occurrence.getTimezone())).toLocalDate().equals(occurrence.getWorkoutDate()));
      result.add(new OccurrenceDto(id, occurrence.getWorkoutDate(), occurrence.getTimezone(), occurrence.getTemplateId(), occurrence.getTemplateId() == null, occurrence.isSkipped(), done));
    }
    return result;
  }
  public void validatePattern(TrainingSettingsDto requested) {
    var days = requested.weeklyPattern() == null ? List.<TrainingSettingsDto.WeeklyDay>of() : requested.weeklyPattern();
    if (days.size() > 7 || days.stream().map(TrainingSettingsDto.WeeklyDay::dayOfWeek).distinct().count() != days.size()) throw new ValidationException("Choose one workout or rest day per weekday");
    days.stream().map(TrainingSettingsDto.WeeklyDay::templateId).filter(Objects::nonNull).forEach(templates::getTemplateEntity);
    if (requested.scheduleExceptions() != null) {
      if (requested.scheduleExceptions().size() > 366 || requested.scheduleExceptions().stream().map(TrainingSettingsDto.ScheduleException::date).distinct().count() != requested.scheduleExceptions().size()) throw new ValidationException("Choose one exception per date, up to 366 dates");
      requested.scheduleExceptions().stream().filter(e -> e.templateId() != null).forEach(e -> templates.getTemplateEntity(e.templateId()));
    }
  }
}
