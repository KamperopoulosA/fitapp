package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;

class SetPrescriptionBoundaryTest {
  private SetPrescription prescription(int field, Object value) {
    Object[] f = {"bench", "barbell", "pronated", SetPrescription.LoadType.EXTERNAL, SetPrescription.SetRole.WORKING,
        SetPrescription.TargetKind.REP_RANGE, 6, 8, 20.0, 2.5, 90, SetPrescription.Strategy.DOUBLE_PROGRESSION};
    if (field >= 0) f[field] = value;
    return new SetPrescription((String)f[0], (String)f[1], (String)f[2], (SetPrescription.LoadType)f[3], (SetPrescription.SetRole)f[4],
        (SetPrescription.TargetKind)f[5], (int)f[6], (int)f[7], (double)f[8], (double)f[9], (int)f[10], (SetPrescription.Strategy)f[11]);
  }
  @Test void validatesAllIndependentSafetyDimensions() {
    for (int field : new int[] {0, 1, 2}) {
      int index = field;
      assertThatCode(() -> prescription(index, "x".repeat(180))).doesNotThrowAnyException();
      for (String invalid : new String[] {"x".repeat(181), "forbidden|delimiter"}) assertThatThrownBy(() -> prescription(index, invalid)).isInstanceOf(RuntimeException.class);
    }
    for (Object invalid : new Object[] {null, "", "  "}) assertThatThrownBy(() -> prescription(0, invalid)).isInstanceOf(RuntimeException.class);
    for (int index : new int[] {3,4,5,11}) assertThatThrownBy(() -> prescription(index, null)).isInstanceOf(RuntimeException.class);
    for (double invalid : new double[] {0, -.1, 100.001, Double.NaN, Double.POSITIVE_INFINITY}) assertThatThrownBy(() -> prescription(9, invalid)).isInstanceOf(RuntimeException.class);
    assertThatCode(() -> prescription(9, .001)).doesNotThrowAnyException(); assertThatCode(() -> prescription(9, 100.0)).doesNotThrowAnyException();
    for (int invalid : new int[] {-1,1801}) assertThatThrownBy(() -> prescription(10, invalid)).isInstanceOf(RuntimeException.class);
    assertThatCode(() -> prescription(10, 0)).doesNotThrowAnyException(); assertThatCode(() -> prescription(10, 1800)).doesNotThrowAnyException();
    assertThat(prescription(1, null).equipment()).isEmpty(); assertThat(prescription(2, null).grip()).isEmpty();
    assertThat(prescription(1, " barbell ").equipment()).isEqualTo("barbell"); assertThat(prescription(2, " neutral ").grip()).isEqualTo("neutral");
    assertThat(prescription(-1, null).withRole(SetPrescription.SetRole.WARMUP).setRole()).isEqualTo(SetPrescription.SetRole.WARMUP);
  }
}
