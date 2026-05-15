package com.densitycoach.summaries;

public record BenchmarkResultDto(
    boolean recorded,
    String benchmarkType,
    String targetText,
    String resultText,
    String recoveryNote
) {
}
