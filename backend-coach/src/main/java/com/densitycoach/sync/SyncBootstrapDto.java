package com.densitycoach.sync;

import com.densitycoach.exercises.ExerciseDto;
import com.densitycoach.nexttargets.NextTargetDto;
import com.densitycoach.profile.TrainingProfileDto;
import com.densitycoach.progress.ProgressOverviewDto;
import com.densitycoach.sessions.SessionDto;
import com.densitycoach.summaries.HistorySessionDto;
import com.densitycoach.templates.TemplateDto;
import java.util.List;

public record SyncBootstrapDto(
    String syncCursor,
    List<TemplateDto> templates,
    List<ExerciseDto> exerciseCatalog,
    TrainingProfileDto trainingProfile,
    NextTargetDto latestNextTarget,
    SessionDto activeSession,
    List<HistorySessionDto> recentHistory,
    ProgressOverviewDto progressOverview
) {
}
