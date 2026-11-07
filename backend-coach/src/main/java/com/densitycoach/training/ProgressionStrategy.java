package com.densitycoach.training;

import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.sessions.TrainingSession;

public interface ProgressionStrategy {
  NextTarget generate(TrainingSession session);
}
