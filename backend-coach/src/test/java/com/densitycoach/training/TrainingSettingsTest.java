package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class TrainingSettingsTest {
  @Test void pausedDaysDoNotAdvanceChallengeOrCountWorkouts() {
    var start = LocalDate.of(2026, 10, 1);
    var joined = TrainingSettingsDto.defaults().withChallenge(start, null, 0);
    assertThat(joined.challengeGoal()).isEqualTo(3);
    var paused = joined.withChallenge(start, start.plusDays(3), 0);
    assertThat(paused.challengePausedOn(start.plusDays(4))).isTrue();
    var resumed = paused.withChallenge(start, null, 5);
    assertThat(resumed.challengePausedOn(start.plusDays(7))).isTrue();
    assertThat(resumed.challengePausedOn(start.plusDays(8))).isFalse();
    assertThat(resumed.effectiveChallengeDay(start.plusDays(9))).isEqualTo(start.plusDays(4));
    assertThat(resumed.effectiveChallengeDay(start.minusDays(1))).isEqualTo(start.minusDays(1));
    var left = resumed.withChallenge(null, null, 0);
    assertThat(left.challengePauses()).isEmpty();
    assertThat(left.challengeGoal()).isZero();
  }
  @Test void repeatedPausePeriodsAccumulateWithoutMovingEarlierHistory() {
    var start = LocalDate.of(2026, 10, 1);
    var resumed = TrainingSettingsDto.defaults().withChallenge(start, null, 0)
        .withChallenge(start, start.plusDays(2), 0).withChallenge(start, null, 3)
        .withChallenge(start, start.plusDays(10), 3).withChallenge(start, null, 5);
    assertThat(resumed.effectiveChallengeDay(start.plusDays(6))).isEqualTo(start.plusDays(3));
    assertThat(resumed.effectiveChallengeDay(start.plusDays(13))).isEqualTo(start.plusDays(8));
  }
}
