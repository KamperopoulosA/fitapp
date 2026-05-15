package com.densitycoach.summaries;

import java.util.List;
import java.util.UUID;

public record SessionTimelineDto(
    UUID sessionId,
    String templateName,
    List<SessionTimelineBlockDto> blocks
) {
}
