package com.densitycoach.coach;

import java.util.UUID;

public record ProgressionAiAdviceRequested(UUID sessionId, UUID nextTargetId) {
}
