package com.densitycoach.coach;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class SpringAiProgressionAiService implements ProgressionAiService {
  private final ObjectProvider<ChatClient.Builder> chatClientBuilder;
  private final boolean enabled;
  private final String provider;
  private final String model;

  public SpringAiProgressionAiService(
      ObjectProvider<ChatClient.Builder> chatClientBuilder,
      @Value("${density.ai.enabled:false}") boolean enabled,
      @Value("${density.ai.provider:disabled}") String provider,
      @Value("${density.ai.model:deterministic-fallback}") String model
  ) {
    this.chatClientBuilder = chatClientBuilder;
    this.enabled = enabled;
    this.provider = provider;
    this.model = model;
  }

  @Override
  public AiProgressionAdviceResult enrich(ProgressionAiContext context) {
    if (!enabled) {
      return AiProgressionAdviceResult.disabled(provider, model, context.targetText());
    }

    var builder = chatClientBuilder.getIfAvailable();
    if (builder == null) {
      return AiProgressionAdviceResult.fallback(provider, model, "No Spring AI ChatClient is configured.", context.targetText());
    }

    try {
      var result = builder.build()
          .prompt()
          .system("""
              You are a private calisthenics progression coach. Return safe, concise JSON for the requested Java record.
              Do not provide diagnosis, injury treatment, medical claims, or target changes beyond the deterministic bounds.
              """)
          .user(promptFor(context))
          .call()
          .entity(AiProgressionAdviceResult.class);
      if (result == null) {
        return AiProgressionAdviceResult.fallback(provider, model, "Spring AI returned no structured advice.", context.targetText());
      }
      return new AiProgressionAdviceResult(
          AiAdviceStatus.GENERATED,
          valueOrDefault(result.provider(), provider),
          valueOrDefault(result.model(), model),
          result.summary(),
          result.personalizedExplanation(),
          result.coachingCues(),
          result.riskFlags(),
          result.suggestedAdjustment(),
          result.confidence(),
          result.error()
      );
    } catch (RuntimeException exception) {
      return AiProgressionAdviceResult.error(provider, model, exception.getMessage(), context.targetText());
    }
  }

  private String promptFor(ProgressionAiContext context) {
    return """
        Deterministic next target:
        template=%s
        target=%s
        classification=%s
        decision=%s
        reason=%s
        sessionSignals=%s

        User profile:
        goal=%s
        experience=%s
        daysPerWeek=%d
        sessionMinutes=%d
        equipment=%s
        constraints=%s
        progressionAggressiveness=%s

        Return coaching cues, risk flags, and an optional suggestedAdjustment. Do not replace the target.
        """.formatted(
        context.templateName(),
        context.targetText(),
        context.classification(),
        context.decision(),
        context.deterministicReason(),
        context.sessionSignals(),
        context.goal(),
        context.experienceLevel(),
        context.trainingDaysPerWeek(),
        context.preferredSessionMinutes(),
        context.equipment(),
        context.constraintNotes(),
        context.progressionAggressiveness()
    );
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }
}
