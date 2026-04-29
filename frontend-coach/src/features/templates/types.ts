export type TemplateCategory = 'Push' | 'Pull' | 'Legs';

export type TemplateExercise = {
  name: string;
  target: {
    value: number;
    unit: 'reps' | 'seconds';
  };
  interval: string;
  sets: number;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  category: TemplateCategory;
  focus: string;
  intervalType: 'EMOM' | 'Density';
  durationMinutes: number;
  timing: {
    workSeconds: number;
    restSeconds: number;
  };
  exercises: TemplateExercise[];
};
