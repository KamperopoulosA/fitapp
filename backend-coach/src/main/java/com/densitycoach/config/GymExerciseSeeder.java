package com.densitycoach.config;

import com.densitycoach.exercises.ExerciseCatalogItem;
import com.densitycoach.exercises.ExerciseCatalogRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class GymExerciseSeeder implements CommandLineRunner {
  private final ExerciseCatalogRepository repository;
  public GymExerciseSeeder(ExerciseCatalogRepository repository) { this.repository = repository; }
  @Override @Transactional public void run(String... args) {
    String[][] exercises = {
      {"barbell-bench-press", "Barbell Bench Press", "barbell,bench", "chest,triceps", "Keep your grip and setup consistent between sessions. Record bar and plates as total external load."},
      {"dumbbell-bench-press", "Dumbbell Bench Press", "dumbbells,bench", "chest,triceps", "Use a consistent bench angle. Record the combined load of both dumbbells."},
      {"barbell-squat", "Barbell Squat", "barbell,rack", "quadriceps,glutes", "Use the same squat variation and range of motion when comparing sessions. Record total bar and plate load."},
      {"barbell-deadlift", "Barbell Deadlift", "barbell", "posterior chain", "Choose a consistent stance and variation. Record each working set with total external load."},
      {"machine-leg-press", "Machine Leg Press", "leg press machine", "quadriceps,glutes", "Compare sessions on the same machine with the same setup. Machine loads are not interchangeable."},
      {"cable-lat-pulldown", "Cable Lat Pulldown", "cable machine", "back,biceps", "Keep the attachment and grip consistent. Record the selected machine load."},
      {"dumbbell-row", "Dumbbell Row", "dumbbell,bench", "back,biceps", "Record repetitions per side and the load of the dumbbell used. Keep this convention consistent."},
      {"barbell-overhead-press", "Barbell Overhead Press", "barbell", "shoulders,triceps", "Use a consistent standing or seated variation. Record total bar and plate load."}
    };
    for (var e : exercises) if (!repository.existsById(e[0])) repository.save(ExerciseCatalogItem.gym(e[0], e[1], e[2], e[3], e[4]));
  }
}
