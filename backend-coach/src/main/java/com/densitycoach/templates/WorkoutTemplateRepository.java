package com.densitycoach.templates;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkoutTemplateRepository extends JpaRepository<WorkoutTemplate, String> {
  List<WorkoutTemplate> findAllByEnabledTrueOrderByDisplayOrderAsc();
}
