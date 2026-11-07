package com.densitycoach.training;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface TrainingWorkspaceRepository extends JpaRepository<TrainingWorkspace, UUID> { }
