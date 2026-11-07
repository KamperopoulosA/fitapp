export type TemplateCategory = 'Push' | 'Pull' | 'Legs';

export type TemplateExercise = {
  setPlans?: import('../../shared/api/dtos').SetPlan[];
  groupId?: string;
  groupRestSeconds?: number;
  prescription?: import('../../shared/api/dtos').SetPrescription;
  warmupSets?: number;
  id: string;
  name: string;
  target: {
    value: number;
    unit: 'reps' | 'seconds';
  };
  interval: string;
  sets: number;
  exerciseFamily?: string;
  variationName?: string;
  variationRank?: number;
  defaultLoadKg?: number;
  benchmarkEligible?: boolean;
};

export type WorkoutTemplate = {
  routineRevisionId?: string;
  version?: number;
  workoutMode?: import('../../shared/api/dtos').WorkoutMode;
  id: string;
  name: string;
  category: TemplateCategory;
  focus: string;
  intervalType: 'EMOM' | 'Density';
  durationMinutes: number;
  plannedSets: number;
  plannedTargetText: string;
  customTemplate?: boolean;
  routineFolder?: string;
  tags?: string[];
  level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  equipment?: string[];
  progressionMode?: 'VOLUME_FIRST' | 'REPS_FIRST' | 'LOAD_FIRST' | 'DENSITY_FIRST' | 'MAINTENANCE';
  timing: {
    workSeconds: number;
    restSeconds: number;
  };
  exercises: TemplateExercise[];
};
