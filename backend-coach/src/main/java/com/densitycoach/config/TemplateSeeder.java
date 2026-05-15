package com.densitycoach.config;

import com.densitycoach.templates.IntervalType;
import com.densitycoach.progression.ProgressionProfile;
import com.densitycoach.progression.ProgressionMode;
import com.densitycoach.templates.TargetUnit;
import com.densitycoach.templates.TemplateCategory;
import com.densitycoach.templates.TemplateExercise;
import com.densitycoach.templates.WorkoutTemplate;
import com.densitycoach.templates.WorkoutTemplateRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class TemplateSeeder implements CommandLineRunner {
  private final WorkoutTemplateRepository repository;

  public TemplateSeeder(WorkoutTemplateRepository repository) {
    this.repository = repository;
  }

  @Override
  @Transactional
  public void run(String... args) {
    if (repository.count() > 0) {
      return;
    }

    repository.save(pushA());
    repository.save(pushB());
    repository.save(pullA());
    repository.save(pullB());
    repository.save(legsA());
  }

  private WorkoutTemplate pushA() {
    var template = new WorkoutTemplate(
        "push-a",
        "Push A",
        TemplateCategory.PUSH,
        "Horizontal push volume",
        IntervalType.EMOM,
        20,
        45,
        15,
        1
    );
    template.setProgressionMode(ProgressionMode.REPS_FIRST);
    template.addExercise(new TemplateExercise("Ring Push-Up", 1, 10, 8, TargetUnit.REPS, "Every minute", ProgressionProfile.GENERAL, "Push-Up", "Ring Push-Up", 4, null, false));
    template.addExercise(new TemplateExercise("Pike Push-Up", 2, 10, 5, TargetUnit.REPS, "Every minute", ProgressionProfile.GENERAL, "Pike Push-Up", "Pike Push-Up", 2, null, false));
    return template;
  }

  private WorkoutTemplate pushB() {
    var template = new WorkoutTemplate(
        "push-b",
        "Push B",
        TemplateCategory.PUSH,
        "Dips and shoulder strength",
        IntervalType.DENSITY,
        18,
        60,
        30,
        2
    );
    template.setProgressionMode(ProgressionMode.LOAD_FIRST);
    template.addExercise(new TemplateExercise("Weighted Dip", 1, 8, 5, TargetUnit.REPS, "Every 90 seconds", ProgressionProfile.DIPS, "Dip", "Weighted Dip", 3, 20.0, true));
    template.addExercise(new TemplateExercise("Pseudo Planche Lean", 2, 4, 20, TargetUnit.SECONDS, "Hold"));
    return template;
  }

  private WorkoutTemplate pullA() {
    var template = new WorkoutTemplate(
        "pull-a",
        "Pull A",
        TemplateCategory.PULL,
        "Pull-up density",
        IntervalType.EMOM,
        20,
        45,
        15,
        3
    );
    template.setProgressionMode(ProgressionMode.VOLUME_FIRST);
    template.addExercise(new TemplateExercise("Pull-Up", 1, 10, 4, TargetUnit.REPS, "Every minute", ProgressionProfile.PULL_UPS, "Pull-Up", "Pull-Up", 2, null, false));
    template.addExercise(new TemplateExercise("Ring Row", 2, 10, 8, TargetUnit.REPS, "Every minute"));
    return template;
  }

  private WorkoutTemplate pullB() {
    var template = new WorkoutTemplate(
        "pull-b",
        "Pull B",
        TemplateCategory.PULL,
        "Chin-up strength and scap control",
        IntervalType.DENSITY,
        16,
        60,
        30,
        4
    );
    template.setProgressionMode(ProgressionMode.VOLUME_FIRST);
    template.addExercise(new TemplateExercise("Chin-Up", 1, 8, 5, TargetUnit.REPS, "Every 90 seconds", ProgressionProfile.PULL_UPS, "Pull-Up", "Chin-Up", 1, null, false));
    template.addExercise(new TemplateExercise("Scap Pull", 2, 6, 6, TargetUnit.REPS, "Every minute"));
    return template;
  }

  private WorkoutTemplate legsA() {
    var template = new WorkoutTemplate(
        "legs-a",
        "Legs A",
        TemplateCategory.LEGS,
        "Single-leg strength and hamstrings",
        IntervalType.EMOM,
        24,
        45,
        15,
        5
    );
    template.setProgressionMode(ProgressionMode.VOLUME_FIRST);
    template.addExercise(new TemplateExercise("Split Squat", 1, 12, 8, TargetUnit.REPS, "Every minute", ProgressionProfile.SPLIT_SQUATS, "Split Squat", "Bodyweight Split Squat", 1, null, false));
    template.addExercise(new TemplateExercise("Nordic Curl Negative", 2, 6, 3, TargetUnit.REPS, "Every 2 minutes"));
    return template;
  }
}
