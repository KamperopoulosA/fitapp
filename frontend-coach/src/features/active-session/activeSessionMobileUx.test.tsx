import { act, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { SetLogger } from './components/SetLogger';
import { ActiveTimerDisplay } from './components/ActiveTimerDisplay';
import type { PlannedSet } from './types';
import type { WorkoutSuggestion } from './components/WorkoutSuggestionCard';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
  }
  root = undefined;
  container?.remove();
  container = undefined;
});

function render(ui: ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root?.render(ui));
  return container;
}

describe('active session mobile input UX', () => {
  it('lets completed reps become blank and step back to a valid value', () => {
    function Wrapper() {
      const [completedValue, setCompletedValue] = useState('');

      return (
        <SetLogger
          completedValue={completedValue}
          currentSet={plannedSet}
          intervalType="EMOM"
          loadKg={undefined}
          onCompletedValueChange={setCompletedValue}
          onLoadKgChange={() => undefined}
          onSaveSet={() => undefined}
          onUsedBodyweightFallbackChange={() => undefined}
          onVariationNameChange={() => undefined}
          usedBodyweightFallback={false}
          variationName=""
        />
      );
    }

    const view = render(<Wrapper />);
    const input = view.querySelector<HTMLInputElement>('#completed-value');
    const plusButton = [...view.querySelectorAll('button')].find((button) => button.textContent?.trim() === '+1');

    expect(input?.value).toBe('');
    expect(plusButton).toBeDefined();

    act(() => {
      plusButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(input?.value).toBe('1');
  });

  it('renders mid-workout suggestion directly after the hit button', () => {
    const suggestion: WorkoutSuggestion = {
      title: 'Mid-workout suggestion',
      message: 'On track. Keep the target steady for the next sets.',
      reason: '6/10 sets logged.',
      tone: 'on-track',
    };

    const view = render(
      <SetLogger
        completedValue="8"
        currentSet={plannedSet}
        intervalType="EMOM"
        loadKg={undefined}
        onCompletedValueChange={() => undefined}
        onLoadKgChange={() => undefined}
        onSaveSet={() => undefined}
        onUsedBodyweightFallbackChange={() => undefined}
        onVariationNameChange={() => undefined}
        suggestion={suggestion}
        usedBodyweightFallback={false}
        variationName=""
      />,
    );

    const hitButton = [...view.querySelectorAll('button')].find((button) => button.textContent?.includes('HIT 8 REPS'));
    const suggestionTitle = [...view.querySelectorAll('h3')].find((heading) => heading.textContent === 'Mid-workout suggestion');
    const completedLabel = view.querySelector('label[for="completed-value"]');

    expect(hitButton).toBeDefined();
    expect(suggestionTitle).toBeDefined();
    expect(completedLabel).toBeDefined();
    expect(hitButton).toBeTruthy();
    expect(suggestionTitle).toBeTruthy();
    expect(completedLabel).toBeTruthy();

    const hitPosition = hitButton?.compareDocumentPosition(suggestionTitle as Node) ?? 0;
    const suggestionPosition = suggestionTitle?.compareDocumentPosition(completedLabel as Node) ?? 0;

    expect(Boolean(hitPosition & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(suggestionPosition & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });

  it('hides rest controls when every planned set is logged', () => {
    const view = render(
      <ActiveTimerDisplay
        currentSet={plannedSet}
        currentSetIndex={19}
        totalSets={20}
        phase="WORK"
        workSeconds={15}
        restSeconds={15}
        isFinished
        isPaused={false}
        isSoundEnabled={false}
        onRestComplete={() => undefined}
        onSkipRest={() => undefined}
        onSoundEnabledChange={() => undefined}
        onTogglePaused={() => undefined}
      />,
    );

    expect(view.textContent).toContain('All planned sets are logged');
    expect([...view.querySelectorAll('button')].some((button) => button.textContent?.includes('Skip Rest'))).toBe(false);
  });
});

const plannedSet: PlannedSet = {
  id: 'planned-set-1',
  blockId: 'block-1',
  exerciseName: 'Ring Push-Up',
  exerciseSetNumber: 1,
  target: { value: 8, unit: 'reps' },
  exerciseFamily: 'HORIZONTAL_PUSH',
  variationName: 'Ring Push-Up',
  variationRank: 1,
  benchmarkEligible: false,
};
