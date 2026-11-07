import { apiRequest } from '../../../shared/api/client';
import { isDevTrustedAuthSession } from '../../../shared/auth/authStorage';
import { cacheHistory, getCachedHistory, getIdMapRecord } from '../../../shared/offline/offlineDb';
import { NetworkError } from '../../../shared/offline/workoutQueue';
import {
  buildOfflineTimeline,
  getOfflineSession,
  listOfflineHistorySessions,
} from '../../../shared/offline/offlineSessions';
import type {
  ExerciseHistoryItemDto,
  ExerciseTrendDto,
  HistorySessionDto,
  PageResponseDto,
  SessionTimelineDto,
} from '../../../shared/api/dtos';
import type { ExerciseTrend, HistorySession, SessionTimeline } from '../types';

export function listHistorySessions() {
  return apiRequest<PageResponseDto<HistorySessionDto>>('/api/v1/sessions?page=0&size=20')
    .then(async (page) => {
      await cacheHistory(page.content);
      return (await mergePendingHistory(page.content)).map(toHistorySession);
    })
    .catch(async (error) => {
      if (error instanceof NetworkError || isDevTrustedAuthSession()) {
        return (await mergePendingHistory(await getCachedHistory())).map(toHistorySession);
      }
      throw error;
    });
}

async function mergePendingHistory(cached: HistorySessionDto[]) {
  const mappings = await getIdMapRecord();
  const pending = listOfflineHistorySessions().filter((item) => !mappings[item.sessionId]);
  const byId = new Map([...cached, ...pending].map((item) => [item.sessionId, item]));
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function getExerciseHistory(exerciseId: string) {
  return apiRequest<ExerciseHistoryItemDto[]>(`/api/v1/exercises/${exerciseId}/history`).then((items) =>
    items.map((item) => ({
      sessionId: item.sessionId,
      date: formatDate(item.date),
      templateName: item.templateName,
      exerciseName: item.exerciseName,
      plannedTarget: item.plannedTargetText,
      completedResult: item.completedResultText,
      classification: item.classification,
      nextTargetText: item.nextTargetText,
      prLabels: item.prLabels ?? [],
      benchmarkRecorded: item.benchmarkRecorded ?? false,
    })),
  );
}

export function getExerciseTrend(exerciseId: string): Promise<ExerciseTrend> {
  return apiRequest<ExerciseTrendDto>(`/api/v1/exercises/${exerciseId}/trend`);
}

export async function getSessionTimeline(sessionId: string): Promise<SessionTimeline> {
  const offlineSession = getOfflineSession(sessionId);
  const mappings = await getIdMapRecord();
  const timelinePromise = (isDevTrustedAuthSession() || (sessionId.startsWith('local-') && !mappings[sessionId])) && offlineSession
    ? Promise.resolve(buildOfflineTimeline(offlineSession))
    : apiRequest<SessionTimelineDto>(`/api/v1/sessions/${mappings[sessionId] ?? sessionId}/timeline`).catch((error) => {
      if (error instanceof NetworkError && offlineSession) return buildOfflineTimeline(offlineSession);
      throw error;
    });

  return timelinePromise.then((timeline) => ({
    sessionId: timeline.sessionId,
    templateName: timeline.templateName,
    blocks: timeline.blocks.map((block) => ({
      exerciseId: block.exerciseId,
      exerciseName: block.exerciseName,
      plannedTarget: block.plannedTargetText,
      completedResult: block.completedResultText,
      classification: block.classification,
      decision: block.decision,
      nextTargetText: block.nextTargetText,
      progressionLever: block.progressionLever,
      explanation: block.explanation,
      whyThisTarget: block.whyThisTarget ?? block.explanation,
    })),
  }));
}

function toHistorySession(session: HistorySessionDto): HistorySession {
  return {
    workoutMode: session.workoutMode,
    id: session.sessionId,
    date: formatDate(session.date),
    templateName: session.templateName,
    mainExerciseId: session.mainExerciseId,
    mainExercise: session.mainExercise,
    plannedTarget: session.plannedTargetText,
    completedResult: session.completedResultText,
    classification: session.classification,
    nextTargetText: session.nextTargetText,
    prLabels: session.prLabels ?? [],
    benchmarkRecorded: session.benchmarkRecorded ?? false,
  };
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
