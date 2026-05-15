# Density Coach MVP API Contract

Density Coach is a timer and logger for EMOM/density calisthenics. The MVP API supports the core loop:

`Today -> Templates -> Active Session -> Session Summary -> Next Target -> History`

The backend owns session persistence, set logs, summary generation, and next-target generation. The frontend displays returned DTOs and must not calculate progression.

## Endpoint Table

| Method | Endpoint | Purpose | Success |
| --- | --- | --- | --- |
| `GET` | `/api/v1/templates` | List MVP workout templates | `200 TemplateDto[]` |
| `GET` | `/api/v1/templates/{templateId}` | Get one template by id | `200 TemplateDto` |
| `POST` | `/api/v1/sessions` | Start an active session from a template | `201 SessionDto` |
| `GET` | `/api/v1/sessions/active` | Get current active session | `200 SessionDto` |
| `GET` | `/api/v1/sessions/{sessionId}` | Get session details | `200 SessionDto` |
| `POST` | `/api/v1/sessions/{sessionId}/sets` | Log one planned set | `201 SetLogDto` |
| `PATCH` | `/api/v1/sessions/{sessionId}/sets/{setLogId}` | Update one set log | `200 SetLogDto` |
| `POST` | `/api/v1/sessions/{sessionId}/complete` | Complete session and generate next target | `200 SessionSummaryDto` |
| `GET` | `/api/v1/sessions/{sessionId}/summary` | Get completed session summary | `200 SessionSummaryDto` |
| `GET` | `/api/v1/next-targets/latest` | Get latest next target for Today | `200 NextTargetDto` |
| `GET` | `/api/v1/next-targets/latest?templateId={templateId}` | Get latest next target for a template | `200 NextTargetDto` |
| `GET` | `/api/v1/sessions?page=0&size=20` | Get session history | `200 PageResponse<HistorySessionDto>` |
| `GET` | `/api/v1/sessions?templateId={templateId}&exerciseId={exerciseId}&page=0&size=20` | Get filtered session history | `200 PageResponse<HistorySessionDto>` |

## DTO Definitions

### Enums

```ts
type TemplateCategory = 'PUSH' | 'PULL' | 'LEGS';
type IntervalType = 'EMOM' | 'DENSITY';
type TargetUnit = 'REPS' | 'SECONDS';
type SessionStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
type SetLogStatus = 'COMPLETED' | 'FAILED' | 'SKIPPED';
type NextTargetClassification = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
```

### Templates

```ts
type TemplateDto = {
  id: string;
  name: string;
  category: TemplateCategory;
  focus: string;
  intervalType: IntervalType;
  estimatedDurationMinutes: number;
  timing: TemplateTimingDto;
  exercises: TemplateExerciseDto[];
};

type TemplateTimingDto = {
  workSeconds: number;
  restSeconds: number;
};

type TemplateExerciseDto = {
  id: string;
  name: string;
  order: number;
  sets: number;
  target: TemplateTargetDto;
  intervalLabel: string;
};

type TemplateTargetDto = {
  value: number;
  unit: TargetUnit;
};
```

### Sessions

```ts
type StartSessionRequest = {
  templateId: string;
};

type SessionDto = {
  id: string;
  templateId: string;
  templateName: string;
  status: SessionStatus;
  intervalType: IntervalType;
  startedAt: string;
  completedAt?: string;
  plannedSets: PlannedSetDto[];
  setLogs: SetLogDto[];
};

type PlannedSetDto = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  targetValue: number;
  targetUnit: TargetUnit;
};
```

### Set Logs

```ts
type LogSetRequest = {
  blockId: string;
  setNumber: number;
  completedReps: number;
  status: SetLogStatus;
};

type UpdateSetLogRequest = {
  completedReps: number;
  status: SetLogStatus;
};

type SetLogDto = {
  id: string;
  plannedSetId: string;
  blockId: string;
  exerciseName: string;
  setNumber: number;
  plannedValue: number;
  plannedUnit: TargetUnit;
  completedReps: number;
  status: SetLogStatus;
  loggedAt: string;
};
```

### Completion And Summary

```ts
type CompleteSessionRequest = {
  rpe?: number;
  jointStress?: 'NONE' | 'MILD' | 'HIGH';
  difficulty?: 'EASY' | 'NORMAL' | 'HARD';
  notes?: string;
};

type SessionSummaryDto = {
  sessionId: string;
  templateName: string;
  completedBlock: string;
  plannedTargetText: string;
  completedResultText: string;
  totals: SessionTotalsDto;
  setResults: SetLogDto[];
  blocksSummary: BlockSummaryDto[];
  rpe?: number;
  jointStress?: 'NONE' | 'MILD' | 'HIGH';
  difficulty?: string;
  notes?: string;
  nextTarget: NextTargetDto;
};

type SessionTotalsDto = {
  planned: VolumeTotalDto[];
  completed: VolumeTotalDto[];
  totalPlannedReps: number;
  totalCompletedReps: number;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
};

type VolumeTotalDto = {
  unit: TargetUnit;
  value: number;
};

type BlockSummaryDto = {
  blockId: string;
  blockName: string;
  plannedSets: number;
  loggedSets: number;
  plannedValue: number;
  plannedUnit: TargetUnit;
  completedTotal: number;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
};
```

### Next Targets

```ts
type NextTargetDto = {
  id: string;
  templateId: string;
  templateName: string;
  exerciseId: string;
  exerciseName: string;
  classification: NextTargetClassification;
  decision: 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
  targetText: string;
  progressionLever: string;
  explanation: string;
  safetyNote?: string;
  confidence: number;
  generatedFromSessionId: string;
  createdAt: string;
};
```

### History

```ts
type HistorySessionDto = {
  sessionId: string;
  date: string;
  templateName: string;
  mainExercise: string;
  plannedTargetText: string;
  completedResultText: string;
  classification: NextTargetClassification;
  nextTargetText: string;
};

type PageResponse<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
```

## Validation Rules

- `templateId` must exist and reference an enabled MVP template.
- Only one `ACTIVE` session is allowed in MVP.
- A session can move from `ACTIVE` to `COMPLETED`; `CANCELLED` is reserved for future cancellation behavior.
- `blockId` and `setNumber` must resolve to a planned set on the target session.
- `setNumber` must be greater than or equal to `1`.
- A planned set can only have one set log. Duplicate `POST` requests for the same `blockId + setNumber` return `409`; use `PATCH` to correct an existing log.
- Sets cannot be logged or updated after session status is `COMPLETED`.
- Sets cannot be logged or updated after session status is `CANCELLED`.
- `completedReps` must be greater than or equal to `0`.
- `SKIPPED` stores `completedReps` as `0`.
- `COMPLETED` requires `completedReps >= plannedValue`.
- If `completedReps < plannedValue`, callers should send `FAILED`.
- `rpe`, when provided, must be between `1` and `10`.
- `jointStress`, when provided, must be `NONE`, `MILD`, or `HIGH`.
- `page` must be `>= 0`.
- `size` must be between `1` and `50`.

## Error Response Format

```ts
type ApiErrorResponse = {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  code?: string;
  fieldErrors?: FieldErrorResponse[];
};

type FieldErrorResponse = {
  field: string;
  message: string;
};
```

Common status codes:

| Status | Use |
| --- | --- |
| `400` | Malformed JSON or invalid request syntax |
| `404` | Template, session, planned set, set log, summary, or next target not found |
| `409` | Invalid state, duplicate active session, duplicate set log, or completed-session mutation |
| `422` | Bean validation or domain validation failure |
| `500` | Unexpected backend error |

Example:

```json
{
  "timestamp": "2026-04-29T13:00:00Z",
  "status": 422,
  "error": "Unprocessable Entity",
  "message": "Completed sets must meet or exceed the planned target",
  "path": "/api/v1/sessions/8d1c/sets",
  "code": "VALIDATION_ERROR",
  "fieldErrors": []
}
```

## Frontend Integration Notes

- Today page calls `GET /api/v1/next-targets/latest` for the latest next target.
- Templates page calls `GET /api/v1/templates`.
- Start Session calls `POST /api/v1/sessions` with `templateId`, then routes to the active session using returned `session.id`.
- Active Session renders from `SessionDto.plannedSets` and `SessionDto.setLogs`.
- Timer countdown can remain frontend-owned for MVP; persisted set/session state comes from the backend.
- Set status buttons call `POST /api/v1/sessions/{sessionId}/sets`.
- Corrections call `PATCH /api/v1/sessions/{sessionId}/sets/{setLogId}`.
- Finish Session calls `POST /api/v1/sessions/{sessionId}/complete`.
- Session Summary uses the completion response or `GET /api/v1/sessions/{sessionId}/summary`.
- History calls `GET /api/v1/sessions?page=0&size=20`.
- The frontend must display `NextTargetDto.targetText`, `decision`, `progressionLever`, `explanation`, optional `safetyNote`, and `confidence` as backend-owned output.
- The frontend must not calculate next targets, progression decisions, or progression classification.

## Backend Service Boundary Notes

- Controllers should stay thin and only handle request mapping, validation, and response status.
- `WorkoutTemplateService` owns template lookup and enabled-template validation.
- `SessionService` owns session lifecycle, active-session guardrails, set logging, set-log updates, completion, and history orchestration.
- `SessionSummaryService` owns summary DTO assembly from persisted planned sets and set logs.
- `NextTargetService` owns persistence and lookup of next-target records.
- `ProgressionEngine` owns next-target generation, including exercise-specific profiles and repeat/progress/deload decisions. It should remain isolated so advanced progression rules can be added later without changing controllers.
- JPA entities must not be returned directly from controllers.
- Planned sets should be copied onto the session at start time so historical summaries are stable even if templates change later.
- MVP persistence should stay monolithic and PostgreSQL-ready.
- No auth, payments, social features, AI chat, wearable sync, or advanced analytics belong in this contract.
