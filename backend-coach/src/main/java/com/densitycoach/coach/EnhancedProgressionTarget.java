package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTarget;

public record EnhancedProgressionTarget(
    NextTarget target,
    AiProgressionDecisionResult decision,
    String contextHash,
    long latencyMs
) {
}
