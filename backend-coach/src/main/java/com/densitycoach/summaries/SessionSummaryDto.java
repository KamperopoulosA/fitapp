package com.densitycoach.summaries;

import com.densitycoach.nexttargets.NextTargetDto;
import com.densitycoach.sessions.SetLogDto;
import java.util.List;
import java.util.UUID;

public record SessionSummaryDto(
    UUID sessionId,
    String templateName,
    String completedBlock,
    String plannedTargetText,
    String completedResultText,
    SessionTotalsDto totals,
    List<SetLogDto> setResults,
    List<BlockSummaryDto> blocksSummary,
    Integer rpe,
    String jointStress,
    String energy,
    String difficulty,
    String notes,
    BenchmarkResultDto benchmarkResult,
    List<String> prLabels,
    NextTargetDto nextTarget
) {
}
