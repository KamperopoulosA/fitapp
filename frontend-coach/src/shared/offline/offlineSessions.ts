import type {
  HistorySessionDto,
  SessionDto,
  SessionSummaryDto,
  SessionTimelineDto,
  TemplateDto,
  VolumeTotalDto,
  NextTargetClassificationDto,
} from '../api/dtos';
import type { WorkoutTemplate } from '../../features/templates/types';
import { accountStorage } from './accountScope';

const OFFLINE_SESSIONS_KEY = 'densityCoach.offlineSessions';
const OFFLINE_TEMPLATES_KEY = 'densityCoach.offlineTemplates';

export function createOfflineSession(template: WorkoutTemplate, clientRequestId: string, persist = true): SessionDto {
  const now = new Date().toISOString();
  const sessionId = `local-${crypto.randomUUID()}`;
  const templateDto = toTemplateDtoFromWorkoutTemplate(template);
  let sessionOrder = 1;

  const session: SessionDto = {
    id: sessionId,
    routineRevisionId: template.routineRevisionId,
    workoutMode: template.workoutMode ?? 'TIMED',
    templateId: template.id,
    templateName: template.name,
    status: 'ACTIVE',
    intervalType: template.intervalType === 'Density' ? 'DENSITY' : 'EMOM',
    startedAt: now,
    plannedSets: template.exercises.flatMap((exercise) =>
      Array.from({ length: exercise.setPlans?.length || exercise.sets + (exercise.warmupSets ?? 0) }, (_, index) => {
        const spec = exercise.setPlans?.[index]; const p = spec?.prescription ?? (exercise.prescription ? { ...exercise.prescription, setRole: index < (exercise.warmupSets ?? 0) ? 'WARMUP' as const : exercise.prescription.setRole } : undefined);
        return ({
        id: `${sessionId}-${exercise.id}-${index + 1}`,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        setNumber: index + 1,
        targetValue: p?.repMin ?? exercise.target.value,
        targetUnit: p ? p.targetKind === 'DURATION' ? 'SECONDS' : 'REPS' : exercise.target.unit === 'seconds' ? 'SECONDS' : 'REPS',
        exerciseFamily: exercise.exerciseFamily ?? exercise.name,
        variationName: exercise.variationName ?? exercise.name,
        variationRank: exercise.variationRank ?? 1,
        defaultLoadKg: p?.loadKg ?? exercise.defaultLoadKg,
        benchmarkEligible: exercise.benchmarkEligible ?? false,
        prescription: p,
        setKey: spec?.setKey ?? `${exercise.id}:${index + 1}`, targetRir: spec?.targetRir, groupId: exercise.groupId, groupRestSeconds: exercise.groupRestSeconds,
        sessionOrder: sessionOrder++,
      }); }),
    ),
    setLogs: [],
  };

  if (persist) {
    saveOfflineSession(session);
    saveOfflineTemplate(templateDto);
    accountStorage.setItem(`densityCoach.offlineSessionRequest.${sessionId}`, clientRequestId);
  }
  return session;
}

export function getOfflineSession(sessionId: string | null): SessionDto | null {
  if (!sessionId) return null;
  return readRecord<SessionDto>(OFFLINE_SESSIONS_KEY)[sessionId] ?? null;
}

export function saveOfflineSession(session: SessionDto) {
  const sessions = readRecord<SessionDto>(OFFLINE_SESSIONS_KEY);
  sessions[session.id] = session;
  accountStorage.setItem(OFFLINE_SESSIONS_KEY, JSON.stringify(sessions));
}

export function appendOfflineSetLog(sessionId: string, log: SessionDto['setLogs'][number]) {
  const session = getOfflineSession(sessionId);
  if (!session) return;
  session.setLogs = [...session.setLogs.filter((existing) => existing.blockId !== log.blockId || existing.setNumber !== log.setNumber), log];
  saveOfflineSession(session);
}

export function getOfflineTemplate(templateId: string | null): TemplateDto | null {
  if (!templateId) return null;
  return readRecord<TemplateDto>(OFFLINE_TEMPLATES_KEY)[templateId] ?? null;
}

function saveOfflineTemplate(template: TemplateDto) {
  const templates = readRecord<TemplateDto>(OFFLINE_TEMPLATES_KEY);
  templates[template.id] = template;
  accountStorage.setItem(OFFLINE_TEMPLATES_KEY, JSON.stringify(templates));
}

export function saveDevOfflineTemplate(template: TemplateDto) {
  saveOfflineTemplate(template);
}

export function listOfflineTemplates() {
  return Object.values(readRecord<TemplateDto>(OFFLINE_TEMPLATES_KEY));
}

export function listOfflineSessions() {
  return Object.values(readRecord<SessionDto>(OFFLINE_SESSIONS_KEY));
}

export function completeOfflineSession(sessionId: string) {
  const session = getOfflineSession(sessionId);
  if (!session) return null;
  const completedSession: SessionDto = {
    ...session,
    status: 'COMPLETED',
    completedAt: new Date().toISOString(),
  };
  saveOfflineSession(completedSession);
  return completedSession;
}

export function savePendingCompletedSession(session: SessionDto, setLogs: SessionDto['setLogs']) {
  const completedSession: SessionDto = {
    ...session,
    status: 'COMPLETED',
    completedAt: new Date().toISOString(),
    setLogs,
  };
  saveOfflineSession(completedSession);
  return completedSession;
}

export function listOfflineHistorySessions(): HistorySessionDto[] {
  return listOfflineSessions()
    .filter((session) => session.status === 'COMPLETED')
    .sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt))
    .map((session) => {
      const firstSet = session.plannedSets[0];
      const summary = buildOfflineSummary(session);
    return {
        sessionId: session.id,
        date: session.completedAt ?? session.startedAt,
        templateName: session.templateName,
        mainExerciseId: firstSet?.exerciseId ?? session.templateId,
        mainExercise: firstSet?.exerciseName ?? session.templateName,
        plannedTargetText: summary.plannedTargetText,
        completedResultText: summary.completedResultText,
        classification: summary.nextTarget.classification,
        nextTargetText: summary.nextTarget.targetText,
        prLabels: [],
        benchmarkRecorded: false,
      };
    });
}

export function buildOfflineSummary(session: SessionDto): SessionSummaryDto {
  const blocks = groupPlannedSets(session);
  const plannedTargetText = blocks.map((block) => formatPlannedBlock(block.name, block.sets, block.targetValue, block.targetUnit)).join(' / ');
  const completedResultText = formatCompletedResult(session);
  const failedSets = session.setLogs.filter((log) => log.status === 'FAILED').length;
  const skippedSets = session.setLogs.filter((log) => log.status === 'SKIPPED').length;
  const completedSets = session.setLogs.filter((log) => log.status === 'COMPLETED').length;
  const classification: NextTargetClassificationDto = failedSets > 0 || skippedSets > 0 ? 'HARD' : 'NORMAL';
  const exerciseTargets = session.workoutMode === 'STRENGTH' ? previewProgression(session) : blocks.map((block, index) => ({
    id: `${session.id}-${block.exerciseId}-next`,
    exerciseId: block.exerciseId,
    exerciseName: block.name,
    classification,
    decision: 'REPEAT' as const,
    targetText: formatPlannedBlock('', block.sets, block.targetValue, block.targetUnit).trim(),
    progressionLever: 'Repeat target',
    explanation: 'Saved locally in dev mode. Connect a real account to sync and generate backend progression.',
    reason: 'Local dev summary uses logged sets only and does not calculate final progression.',
    whyThisTarget: 'The backend ProgressionEngine will calculate the trusted next target after sync.',
    confidence: 0.5,
    displayOrder: index + 1,
  }));

  const targetText = exerciseTargets.map(t => `${t.exerciseName}: ${t.targetText}`).join(' / ') || plannedTargetText || 'Repeat this target';
  return {
    sessionId: session.id,
    templateName: session.templateName,
    completedBlock: blocks.map((block) => block.name).join(' + ') || session.templateName,
    plannedTargetText,
    completedResultText,
    totals: {
      planned: totalsByUnit(session.plannedSets.map((set) => ({ unit: set.targetUnit, value: set.targetValue }))),
      completed: totalsByUnit(session.setLogs.map((log) => ({ unit: log.plannedUnit, value: log.completedReps }))),
      totalPlannedReps: session.plannedSets.filter((set) => set.targetUnit === 'REPS').reduce((sum, set) => sum + set.targetValue, 0),
      totalCompletedReps: session.setLogs.filter((log) => log.plannedUnit === 'REPS').reduce((sum, log) => sum + log.completedReps, 0),
      completedSets,
      failedSets,
      skippedSets,
    },
    setResults: session.setLogs,
    blocksSummary: blocks.map((block) => {
      const logs = session.setLogs.filter((log) => log.blockId === block.exerciseId);
      return {
        blockId: block.exerciseId,
        blockName: block.name,
        plannedSets: block.sets,
        loggedSets: logs.length,
        plannedValue: block.targetValue,
        plannedUnit: block.targetUnit,
        completedTotal: logs.reduce((sum, log) => sum + log.completedReps, 0),
        completedSets: logs.filter((log) => log.status === 'COMPLETED').length,
        failedSets: logs.filter((log) => log.status === 'FAILED').length,
        skippedSets: logs.filter((log) => log.status === 'SKIPPED').length,
      };
    }),
    prLabels: [],
    nextTarget: {
      id: `${session.id}-next`,
      templateId: session.templateId,
      templateName: session.templateName,
      exerciseId: blocks[0]?.exerciseId ?? session.templateId,
      exerciseName: blocks[0]?.name ?? session.templateName,
      classification,
      decision: exerciseTargets.some(t => t.decision === 'REDUCE_LOAD') ? 'REDUCE_LOAD' : exerciseTargets.some(t => t.decision === 'PROGRESS') ? 'PROGRESS' : 'REPEAT',
      decisionSource: 'DETERMINISTIC',
      targetText,
      progressionLever: 'Pending official sync',
      explanation: 'This workout is saved on this device. The trusted backend progression and AI-enhanced decision will appear after sync.',
      reason: 'Device preview is provisional. Sync produces the official progression target.',
      whyThisTarget: 'After sync, the backend ProgressionEngine will calculate the official target and the AI layer may choose a safe bounded candidate.',
      confidence: 0.5,
      exerciseTargets,
      generatedFromSessionId: session.id,
      createdAt: session.completedAt ?? new Date().toISOString(),
    },
  };
}

export function buildOfflineTimeline(session: SessionDto): SessionTimelineDto {
  const summary = buildOfflineSummary(session);
  return {
    sessionId: session.id,
    templateName: session.templateName,
    blocks: summary.blocksSummary.map((block) => {
      const target = summary.nextTarget.exerciseTargets.find((item) => item.exerciseId === block.blockId);
      return {
        exerciseId: block.blockId,
        exerciseName: block.blockName,
        plannedTargetText: formatPlannedBlock(block.blockName, block.plannedSets, block.plannedValue, block.plannedUnit),
        completedResultText: formatCompletedBlock(session, block.blockId, block.blockName),
        classification: target?.classification ?? summary.nextTarget.classification,
        decision: target?.decision ?? summary.nextTarget.decision,
        nextTargetText: target?.targetText ?? summary.nextTarget.targetText,
        progressionLever: target?.progressionLever ?? summary.nextTarget.progressionLever,
        explanation: target?.explanation ?? summary.nextTarget.explanation,
        whyThisTarget: target?.whyThisTarget ?? summary.nextTarget.whyThisTarget,
      };
    }),
  };
}

function readRecord<T>(key: string): Record<string, T> {
  try {
    return JSON.parse(accountStorage.getItem(key) ?? '{}') as Record<string, T>;
  } catch {
    return {};
  }
}

function groupPlannedSets(session: SessionDto) {
  const blocks = new Map<string, {
    exerciseId: string;
    name: string;
    sets: number;
    targetValue: number;
    targetUnit: 'REPS' | 'SECONDS';
  }>();
  for (const set of session.plannedSets) {
    const existing = blocks.get(set.exerciseId);
    if (existing) {
      existing.sets += 1;
    } else {
      blocks.set(set.exerciseId, {
        exerciseId: set.exerciseId,
        name: set.exerciseName,
        sets: 1,
        targetValue: set.targetValue,
        targetUnit: set.targetUnit,
      });
    }
  }
  return [...blocks.values()];
}

function formatPlannedBlock(name: string, sets: number, value: number, unit: 'REPS' | 'SECONDS') {
  const unitLabel = unit === 'SECONDS' ? 'seconds' : 'reps';
  return `${name ? `${name}: ` : ''}${sets} sets x ${value} ${unitLabel}`;
}

function formatCompletedResult(session: SessionDto) {
  if (session.setLogs.length === 0) {
    return 'No sets logged';
  }
  return groupPlannedSets(session)
    .map((block) => formatCompletedBlock(session, block.exerciseId, block.name))
    .join(' + ');
}

function formatCompletedBlock(session: SessionDto, exerciseId: string, exerciseName: string) {
  const logs = session.setLogs.filter((log) => log.blockId === exerciseId);
  if (logs.length === 0) {
    return `${exerciseName}: No sets logged`;
  }
  return `${exerciseName}: ${logs.map((log) => `${log.completedReps}${log.plannedUnit === 'SECONDS' ? 's' : ''}`).join(' + ')}`;
}

function totalsByUnit(values: Array<{ unit: 'REPS' | 'SECONDS'; value: number }>): VolumeTotalDto[] {
  return (['REPS', 'SECONDS'] as const)
    .map((unit) => ({
      unit,
      value: values.filter((item) => item.unit === unit).reduce((sum, item) => sum + item.value, 0),
    }))
    .filter((total) => total.value > 0);
}

function toTemplateDtoFromWorkoutTemplate(template: WorkoutTemplate): TemplateDto {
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
    prescription: exercise.prescription,
    warmupSets: exercise.warmupSets,
  }));

  return {
    id: template.id,
    workoutMode: template.workoutMode ?? 'TIMED',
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
      prescription: exercise.prescription,
      warmupSets: exercise.warmupSets,
    })),
    exercises,
  };
}
import { previewProgression } from '../../features/strength/previewProgression';
