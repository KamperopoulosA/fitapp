package com.densitycoach.exercises;

import com.densitycoach.progression.ProgressionProfile;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import java.util.UUID;

@Entity
public class ExerciseVariation {
  @Id
  private UUID id = UUID.randomUUID();

  private String exerciseFamily;
  private String name;
  private int difficultyRank;

  @Enumerated(EnumType.STRING)
  private ProgressionProfile defaultProgressionProfile;

  protected ExerciseVariation() {
  }

  public ExerciseVariation(
      String exerciseFamily,
      String name,
      int difficultyRank,
      ProgressionProfile defaultProgressionProfile
  ) {
    this.exerciseFamily = exerciseFamily;
    this.name = name;
    this.difficultyRank = difficultyRank;
    this.defaultProgressionProfile = defaultProgressionProfile;
  }

  public UUID getId() {
    return id;
  }

  public String getExerciseFamily() {
    return exerciseFamily;
  }

  public String getName() {
    return name;
  }

  public int getDifficultyRank() {
    return difficultyRank;
  }

  public ProgressionProfile getDefaultProgressionProfile() {
    return defaultProgressionProfile;
  }
}
