import { apiRequest } from '../../../shared/api/client';
import { isDevTrustedAuthSession } from '../../../shared/auth/authStorage';
import type { TemplateDto } from '../../../shared/api/dtos';
import { cacheTemplates, getCachedTemplates } from '../../../shared/offline/offlineDb';
import { listOfflineTemplates, saveDevOfflineTemplate } from '../../../shared/offline/offlineSessions';
import { NetworkError } from '../../../shared/offline/workoutQueue';
import type { TemplateExercise, WorkoutTemplate } from '../types';
import { mockTemplates } from './mockTemplates';

export function listTemplates() {
  return apiRequest<TemplateDto[]>('/api/v1/templates')
    .then((templates) => {
      void cacheTemplates(templates);
      return templates.map(toWorkoutTemplate);
    })
    .catch(async (error) => {
      if (error instanceof NetworkError) {
        const cached = await getCachedTemplates();
        if (cached.length > 0) {
          return cached.map(toWorkoutTemplate);
        }
      }
      if (isDevTrustedAuthSession()) {
        return mergeTemplates(mockTemplates, listOfflineTemplates().map(toWorkoutTemplate));
      }
      throw error;
    });
}

export function getTemplate(templateId: string) {
  return apiRequest<TemplateDto>(`/api/v1/templates/${templateId}`)
    .then(toWorkoutTemplate)
    .catch(async (error) => {
      if (error instanceof NetworkError) {
        const cached = (await getCachedTemplates()).find((template) => template.id === templateId);
        if (cached) {
          return toWorkoutTemplate(cached);
        }
      }
      if (isDevTrustedAuthSession()) {
        const template = mergeTemplates(mockTemplates, listOfflineTemplates().map(toWorkoutTemplate))
          .find((mockTemplate) => mockTemplate.id === templateId);
        if (template) {
          return template;
        }
      }
      throw error;
    });
}

export function createTemplate(input: CreateTemplateInput) {
  if (isDevTrustedAuthSession()) {
    const template = createLocalTemplate(input);
    saveDevOfflineTemplate(template);
    return Promise.resolve(toWorkoutTemplate(template));
  }
  return apiRequest<TemplateDto>('/api/v1/templates', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then(toWorkoutTemplate);
}

export function toWorkoutTemplate(template: TemplateDto): WorkoutTemplate {
  const exercises: TemplateExercise[] = (template.blocks.length > 0 ? template.blocks : template.exercises).map((exercise) => ({
    id: exercise.id,
    name: exercise.name,
    target: {
      value: exercise.target.value,
      unit: exercise.target.unit === 'SECONDS' ? 'seconds' : 'reps',
    },
    interval: exercise.intervalLabel,
    sets: 'plannedSets' in exercise ? exercise.plannedSets : exercise.sets,
    exerciseFamily: exercise.exerciseFamily,
    variationName: exercise.variationName,
    variationRank: exercise.variationRank,
    defaultLoadKg: exercise.defaultLoadKg,
    benchmarkEligible: exercise.benchmarkEligible,
  }));

  return {
    id: template.id,
    name: template.name,
    category: toTemplateCategory(template.category),
    focus: template.focus,
    intervalType: template.intervalType === 'DENSITY' ? 'Density' : 'EMOM',
    durationMinutes: template.estimatedDurationMinutes,
    plannedSets: template.plannedSets,
    plannedTargetText: template.plannedTargetText,
    customTemplate: template.customTemplate,
    routineFolder: template.routineFolder ?? 'Strength',
    tags: template.tags ?? [],
    level: template.level ?? 'INTERMEDIATE',
    equipment: template.equipment ?? [],
    progressionMode: template.progressionMode,
    timing: template.timing,
    exercises,
  };
}

export function toTemplateDtoFromWorkoutTemplate(template: WorkoutTemplate): TemplateDto {
  const exercises = template.exercises.map((exercise, index) => ({
    id: exercise.id,
    name: exercise.name,
    order: index + 1,
    sets: exercise.sets,
    target: {
      value: exercise.target.value,
      unit: exercise.target.unit === 'seconds' ? 'SECONDS' as const : 'REPS' as const,
    },
    intervalLabel: exercise.interval,
    exerciseFamily: exercise.exerciseFamily ?? exercise.name,
    variationName: exercise.variationName ?? exercise.name,
    variationRank: exercise.variationRank ?? index + 1,
    defaultLoadKg: exercise.defaultLoadKg,
    benchmarkEligible: exercise.benchmarkEligible ?? false,
  }));

  return {
    id: template.id,
    name: template.name,
    category: template.category.toUpperCase() as TemplateDto['category'],
    focus: template.focus,
    description: template.focus,
    intervalType: template.intervalType === 'Density' ? 'DENSITY' : 'EMOM',
    estimatedDurationMinutes: template.durationMinutes,
    plannedSets: template.plannedSets,
    plannedTargetText: template.plannedTargetText,
    customTemplate: template.customTemplate ?? false,
    routineFolder: template.routineFolder ?? 'Strength',
    tags: template.tags ?? [],
    level: template.level ?? 'INTERMEDIATE',
    equipment: template.equipment ?? [],
    progressionMode: template.progressionMode ?? 'VOLUME_FIRST',
    timing: template.timing,
    blocks: exercises.map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      order: exercise.order,
      plannedSets: exercise.sets,
      target: exercise.target,
      intervalLabel: exercise.intervalLabel,
      exerciseFamily: exercise.exerciseFamily,
      variationName: exercise.variationName,
      variationRank: exercise.variationRank,
      defaultLoadKg: exercise.defaultLoadKg,
      benchmarkEligible: exercise.benchmarkEligible,
    })),
    exercises,
  };
}

export type CreateTemplateInput = {
  name: string;
  category: 'PUSH' | 'PULL' | 'LEGS';
  focus: string;
  intervalType: 'EMOM' | 'DENSITY';
  estimatedDurationMinutes: number;
  workSeconds: number;
  restSeconds: number;
  progressionMode?: 'VOLUME_FIRST' | 'REPS_FIRST' | 'LOAD_FIRST' | 'DENSITY_FIRST' | 'MAINTENANCE';
  exercises: Array<{
    name: string;
    sets: number;
    targetValue: number;
    targetUnit: 'REPS' | 'SECONDS';
    intervalLabel: string;
    progressionProfile: 'GENERAL' | 'DIPS' | 'PULL_UPS' | 'SPLIT_SQUATS';
    exerciseFamily: string;
    variationName: string;
    variationRank: number;
    defaultLoadKg?: number;
    benchmarkEligible: boolean;
  }>;
};

function toTemplateCategory(category: TemplateDto['category']) {
  if (category === 'PULL') return 'Pull';
  if (category === 'LEGS') return 'Legs';
  return 'Push';
}

function createLocalTemplate(input: CreateTemplateInput): TemplateDto {
  const templateId = `local-template-${crypto.randomUUID()}`;
  const blocks = input.exercises.map((exercise, index) => ({
    id: `${templateId}-exercise-${index + 1}`,
    name: exercise.name,
    order: index + 1,
    plannedSets: exercise.sets,
    target: {
      value: exercise.targetValue,
      unit: exercise.targetUnit,
    },
    intervalLabel: exercise.intervalLabel,
    exerciseFamily: exercise.exerciseFamily,
    variationName: exercise.variationName,
    variationRank: exercise.variationRank,
    defaultLoadKg: exercise.defaultLoadKg,
    benchmarkEligible: exercise.benchmarkEligible,
  }));

  return {
    id: templateId,
    name: input.name,
    category: input.category,
    focus: input.focus,
    description: input.focus,
    intervalType: input.intervalType,
    estimatedDurationMinutes: input.estimatedDurationMinutes,
    plannedSets: input.exercises.reduce((sum, exercise) => sum + exercise.sets, 0),
    plannedTargetText: input.exercises
      .map((exercise) => `${exercise.sets}x${exercise.targetValue}${exercise.targetUnit === 'SECONDS' ? 's' : ''} ${exercise.name}`)
      .join(' + '),
    customTemplate: true,
    routineFolder: 'Custom',
    tags: ['custom'],
    level: 'INTERMEDIATE',
    equipment: ['custom'],
    progressionMode: input.progressionMode ?? 'VOLUME_FIRST',
    timing: {
      workSeconds: input.workSeconds,
      restSeconds: input.restSeconds,
    },
    blocks,
    exercises: blocks.map((block) => ({
      id: block.id,
      name: block.name,
      order: block.order,
      sets: block.plannedSets,
      target: block.target,
      intervalLabel: block.intervalLabel,
      exerciseFamily: block.exerciseFamily,
      variationName: block.variationName,
      variationRank: block.variationRank,
      defaultLoadKg: block.defaultLoadKg,
      benchmarkEligible: block.benchmarkEligible,
    })),
  };
}

function mergeTemplates(primary: WorkoutTemplate[], secondary: WorkoutTemplate[]) {
  const templates = new Map<string, WorkoutTemplate>();
  for (const template of [...primary, ...secondary]) {
    templates.set(template.id, template);
  }
  return [...templates.values()];
}
