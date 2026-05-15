package com.densitycoach.sessions;

import jakarta.validation.constraints.NotBlank;

public record StartSessionRequest(
    @NotBlank String templateId,
    String clientRequestId
) {
}
