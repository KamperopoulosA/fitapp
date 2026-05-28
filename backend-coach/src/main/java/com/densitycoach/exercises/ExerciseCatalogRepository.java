package com.densitycoach.exercises;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExerciseCatalogRepository extends JpaRepository<ExerciseCatalogItem, String> {
  List<ExerciseCatalogItem> findAllByOrderByMovementFamilyAscSkillProgressionOrderAscNameAsc();

  List<ExerciseCatalogItem> findAllBySkillTrackIdIsNotNullOrderBySkillTrackNameAscSkillProgressionOrderAsc();
}
