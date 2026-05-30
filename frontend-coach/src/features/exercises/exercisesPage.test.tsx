import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { ExerciseCatalogItemCard } from './pages/ExercisesPage';
import type { ExerciseDto } from '../../shared/api/dtos';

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
  act(() => root?.render(<MemoryRouter>{ui}</MemoryRouter>));
  return container;
}

describe('exercise catalog card', () => {
  it('uses wrapping classes for long names and links to details', () => {
    const view = render(<ExerciseCatalogItemCard exercise={longExercise} />);
    const link = view.querySelector<HTMLAnchorElement>('a');
    const name = view.querySelector('p');

    expect(link?.getAttribute('href')).toBe('/exercises/very-long-exercise');
    expect(name?.className).toContain('break-words');
    expect(name?.textContent).toContain('Very Long Calisthenics Exercise Name');
  });
});

const longExercise: ExerciseDto = {
  id: 'very-long-exercise',
  name: 'Very Long Calisthenics Exercise Name That Must Wrap Instead Of Overlap',
  movementFamily: 'VERTICAL_PUSH_AND_CORE_STABILITY',
  muscles: ['shoulders', 'core'],
  equipment: 'rings, wall, parallettes, and long equipment text',
  modality: 'SKILL',
  difficulty: 'INTERMEDIATE',
  skillTrackId: 'handstand-push',
  skillTrackName: 'Handstand Push Strength',
  skillProgressionOrder: 2,
  instructions: 'Keep the body tight.',
  bodyweightCapable: true,
  loadCapable: false,
  templateHint: 'Skill block',
};
