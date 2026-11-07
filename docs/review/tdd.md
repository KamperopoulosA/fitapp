# Technical Design Document

As-built analysis, 2026-09-19. Proposed changes are explicitly labeled.

## 1. Architecture Style

The backend is a feature-packaged layered monolith, with controllers, application services, JPA entities/repositories, DTOs, and shared security/error handling. It is not a strictly enforced modular monolith: packages directly access other domains' repositories/entities, and there are no architecture tests constraining dependencies.

The client is a React SPA packaged both for browser use and a Capacitor Android WebView. TanStack Query manages request state, React state manages interactive UI, and localStorage/IndexedDB persist overlapping offline data. A basic service worker supports browser shell caching. This is an offline-capable client in transition, not yet a single coherent local-first data architecture.

Retain the monolith. There is no measured need for microservices; the difficult boundaries are data ownership, durable replay, and asynchronous work, not independent deployments.

## 2. Technology And Deployment

| Layer | Configured technology |
|---|---|
| Backend | Java target 21, Spring Boot 3.4.5, Maven wrapper |
| Persistence | Spring Data JPA, PostgreSQL 16 in local Compose, Flyway V1-V9 |
| Authentication | Spring Security, BCrypt passwords, custom HMAC JWT service |
| AI | Spring AI BOM 1.0.8, ChatClient, provider-specific Maven profiles |
| Frontend | React 19, TypeScript 5.9, Vite 7, TanStack Query 5, React Router 7, Tailwind 3 |
| Mobile | Capacitor 8 Android project, Gradle wrapper |
| Testing | JUnit/Mockito/Spring tests, H2, optional PostgreSQL Testcontainers; Vitest/jsdom |
| Operations | Dockerfiles/Compose, Caddy config, health endpoint, local scripts, GitHub Actions |

The fresh backend tests ran on installed Java 25.0.3 with the Byte Buddy experimental flag; CI requests Java 21. Test reproducibility should pin the supported runtime rather than depend on that flag indefinitely.

Local Compose exposes PostgreSQL at host port 15432. README currently says 5432 and base backend configuration defaults to 5432/8080, while Vite proxies to 8081. Startup scripts/environment must bridge these differences. This documentation drift explains avoidable onboarding failures.

Android embeds a build-time API base URL. Emulator `10.0.2.2` is distinct from a real phone's LAN PC address. Current working-tree Android configuration broadly permits HTTP; restrict that to debug and require HTTPS for distributed releases. Building an APK proves packaging, not reachability, offline durability, or runtime correctness.

## 3. Module Responsibilities

| Backend package | Owns | Key coupling |
|---|---|---|
| `auth`, `config` | Identity, JWT, roles, CORS, account seeding | Security filter -> user repository/current principal |
| `templates` | Routine definitions and metadata | Sessions snapshot template exercises |
| `sessions` | Start/resume/log/update/complete/cancel | Coordinates progression, targets, summaries, and AI |
| `progression` | Deterministic evaluation/classification/decision/target | Reads session history and benchmark repository |
| `nexttargets` | Official targets, child exercise targets, snapshots/benchmarks | Progression/session domain entities |
| `summaries` | Totals and result DTO assembly | Session/target data |
| `exercises` | Catalog, skill tracks, exercise history | Session history and metadata |
| `profile` | Athlete training preferences | Current authenticated user |
| `coach` | Bounded AI decision, advice, audit and coach reads | Sessions, targets, profile, exercise repository |
| `sync` | Bootstrap and mutation replay | Calls multiple application services in one transaction |
| `progress` | Dashboard/trend aggregation | Loads user completed sessions and targets |
| `admin` | Administration and audits | User/session/account services/repositories |

Frontend features broadly mirror these capabilities. `shared/api/dtos.ts` duplicates the Java contract manually. `shared/offline` is the highest-risk cross-feature boundary; UI components should not independently decide persistence/replay semantics.

## 4. Persistent Model

| Entity/table family | Role |
|---|---|
| `app_user` | Account, password hash, role, account state |
| `workout_template`, `template_exercise` | Reusable routine with exercise configuration |
| `training_sessions`, `planned_set`, `set_log` | Workout snapshot and actual performance |
| `next_target`, child exercise targets | Official result and next prescription per exercise |
| Progression snapshots/benchmark events | Supporting decision history and benchmark constraints |
| `exercise_catalog` | App-owned movement metadata and skill ordering |
| `training_profile` | User goal, experience, days, session length, equipment, constraint notes, aggressiveness |
| `ai_progression_advice` | Decision/advice audit, source/status, context hash, provider/model, latency/error |
| `sync_mutation_audit` | Per-user mutation identity, status, server entity and serialized response |
| `admin_audit_log` | Administrative changes |

Important schema properties: migration V9 adds decision source and a unique `(user_id, client_mutation_id)` sync index. It stores `response_json` as varchar(4096), which is too small for potentially large session/summary responses. Existing session/set request-ID indexes and next-target-per-session uniqueness support idempotency but do not by themselves make concurrent replay correct.

Production uses Hibernate validation and Flyway. Most tests instead create the schema with Hibernate/H2. Migration behavior and production limits therefore need dedicated PostgreSQL verification.

## 5. Online Completion Sequence

`SessionService.completeSession` is transactional. It finds the owned session, returns the existing summary if already completed, records completion inputs, runs `ProgressionEngine.generateNextTarget`, invokes `ProgressionAiDecisionEnhancer.enhance`, persists the resulting target/audit, and publishes an advice request. Summary construction occurs before the transaction returns.

The deterministic engine is approximately 700 lines, with nested helpers for evaluation, classification, decision, target generation, and explanations. Rules include completion/volume ratios, late drop-off, recent hard/failed sessions, effort/stress, load fallback, variation eligibility, benchmark cooldown, and profile-specific progression. Some targets remain human-readable instructions rather than fully structured prescriptions, limiting automatic comparisons and application to the next routine.

The decision enhancer builds context and calls the AI through `CompletableFuture.supplyAsync(...).get(timeoutMs, ...)`. Only the provider wait is bounded; history queries/context creation and database commit are outside that budget. The future is not cancelled on timeout, uses the common pool, and can continue consuming provider resources after a fallback response.

After commit, `ProgressionAiOrchestrator.handleAdviceRequested` runs `@Async` with a new transaction. It loads session/target/profile, calls the model, applies advice checks, and saves another audit record. This event is in-memory; a process restart can lose it. Its transaction includes the external model call.

Proposed: immutable decision context, managed bounded executor and provider-level timeouts, limited concurrency, explicit timeout metrics, and a durable advice job/outbox. Keep database transactions short. Preserve idempotent completion while moving external work outside long-lived locks/connections.

## 6. LLM Design And Actual Value

There are two different contracts:

| Contract | Purpose | Can change official target? |
|---|---|---|
| `recommend(ProgressionAiDecisionContext)` | Select candidate IDs with rationale/cues/flags/confidence | Yes, before save if resolver accepts |
| `enrich(ProgressionAiContext)` | Explain saved result and offer coaching | No |

`SpringAiProgressionAiService` uses `.prompt().system(...).user(...).call().entity(...)`. The system message describes a private calisthenics/density coach, candidate-only selection, no medical treatment, and respect for equipment/stress/constraints. The user message contains athlete profile, session signals, recent history, catalog metadata, and candidates.

Current context is less rich than earlier plans imply:

- Current session signals are aggregate completed/failed/skipped counts, RPE, joint stress, energy, and notes. They are not a full set-by-set performance trajectory.
- The five recent sessions per exercise are summarized as timestamp/RPE/stress/log count, without actual reps, load, variation or timing trends.
- Catalog metadata includes family, muscles, equipment, modality, difficulty, skill track/order and instructions.
- Profile includes goal, experience, available days/time/equipment, constraint notes and aggressiveness.
- Context history is user-scoped in repository queries, but cross-user tests for the assembled prompt are still absent.

Consequently, the present AI value is context-sensitive choice between the prescribed target and holding current work, plus personalized explanation. The progressive candidate duplicates the baseline target; it is not a separate more aggressive computed alternative. No RAG, tools, training/fine-tuning, autonomous routine planner, or local on-phone inference is implemented.

Guardrails currently check candidate identity/exercise match, confidence, and a short medical-keyword list. Equipment and injury constraints are primarily instructions to the model, not structured eligibility predicates enforced by the resolver. Candidate membership only protects safety if the supplied candidates are safe; the deload defect shows why this distinction matters.

Proposed improvements: typed target fields (sets/reps/seconds/load/rest/variation), validated safety ordering, structured set-level histories, finite confidence validation in [0,1], per-exercise completeness/uniqueness checks, prompt-version/candidate-version audit, configured provider/model provenance, and an evaluated representative scenario corpus. Model-reported confidence is not a calibrated probability of correctness.

## 7. Offline Storage And Replay

IndexedDB `densityCoach.offlineDb` version 1 contains templates, exerciseCatalog, trainingProfile, sessions, summaries, history, progressOverview, mutations, idMap, syncMeta. There is no separate setLogs store. Several workout operations still persist in localStorage (`offlineSessions`, templates, set logs, queue); authentication and PIN metadata also use localStorage.

Queue writes synchronously update localStorage then fire-and-forget an IndexedDB mutation write. On replay, any nonempty IndexedDB queue takes precedence over the entire legacy queue. The stores have no account namespace and reads use generic IDs such as `current`. `getAll()` returns IndexedDB key order, but no causal replay ordering is applied. The memory fallback in unit tests has different ordering/durability behavior.

`syncOfflineQueue` checks browser online status, validates `/me` for nonempty replay, submits a batch and saved mappings, removes APPLIED/DUPLICATE entries, and refreshes bootstrap. It ignores FAILED result status when deciding to show Synced. The empty-queue refresh is outside its try/catch. The lock is set after asynchronous queue reads and only protects one JavaScript module instance, not multiple tabs.

Backend replay runs the submitted order in one transaction. Failed/conflicted audit records are treated as duplicates on later requests; mappings are only emitted for newly applied operations. LOG_SET incorrectly reuses the local session key for the set-log mapping. `changes(since)` returns the complete bootstrap, so the cursor is not a true change log.

Proposed durable client model:

1. Partition every entity, mutation, query key and mapping by immutable account ID.
2. Commit entity update plus outbox mutation in one IndexedDB transaction; await transaction completion before acknowledging save.
3. Use separate entity identity and parent identity, monotonic sequence and dependency IDs.
4. Replay dependency-ready batches with a single-flight lock and bounded retry/backoff; preserve unknown outcomes.
5. Server atomically commits each successful mutation and receipt; retries return the same outcome and mappings. Conflicts are non-successful until resolved.
6. Reconcile mappings, canonical response entities, local routes and query caches before marking the workout Synced.
7. Version/migrate local schema; handle quota/storage failure explicitly. Never silently substitute volatile memory storage in a supported production device.

## 8. Authentication And Trust Boundaries

JWTs last 30 days and are custom-built/parsed/signed. Passwords use BCrypt. Security filters enforce admin routes, while services perform ownership checks. Session lookup permits legacy null-owner sessions; this should be reviewed against real migrated data and removed or explicitly migrated if private ownership is required.

PIN hashing uses PBKDF2 SHA-256, 150,000 iterations and random 16-byte salt. PIN, attempts, hash and cached bearer token are controlled by the app origin. This is a convenience unlock against casual access, not encrypted offline storage or hardware-backed authentication. A secure-store/biometric phase requires a separate threat model and native implementation.

Boundary risks: account-unscoped caches, 503 clearing cached auth, no general fetch deadline, broad HTTP allowance, custom JWT parsing, production configuration capable of auth-disabled mode, and no configured login rate limiter in inspected application code. A rate limiter might exist outside the repo; none was verified.

## 9. Architecture Characteristics

| Characteristic | Priority | Current assessment | Fitness function to add |
|---|---|---|---|
| Data integrity | Critical | Replay/mapping/transaction defects | Lost-response/crash/concurrent replay yields exactly one logical workout |
| Privacy/isolation | Critical | Backend scoping exists; local account partition missing | A/B account switch and forged-ID tests |
| Progression safety | Critical | Baseline engine useful; candidate floor inconsistent | No permitted candidate violates baseline deload/reduced-load bounds |
| Availability | High | Offline PIN/local paths exist; HTTP error/fallback gaps | Backend unreachable and 503 both preserve eligible offline access |
| Responsiveness | High | AI wait bounded, full request/storage deadlines incomplete | Device local-save and server finish latency tests |
| Recoverability | High | Queue retained initially; retry/reconcile gaps | Kill at each persist/replay stage, reopen and converge |
| Maintainability | High | Feature grouping helps; cross-package coupling ungoverned | ArchUnit rules and frontend import boundaries |
| Testability | High | Useful unit/integration base; infrastructure semantics mocked | Real PostgreSQL and real IndexedDB E2E |
| Observability | Medium-high | Audit records/health present | Correlation IDs, queue age, rejection reason, latency/timeout metrics |
| Scalability | Medium | Unpaged history aggregation and per-exercise history reads | Query-count/latency budgets with large histories |
| Deployability | High | Build/Compose/CI present, config drift | Reproducible runtime, migration, signed-artifact provenance gates |
| Accessibility/usability | High | Responsive classes but no measured accessibility gate | Keyboard/TalkBack, text scaling, contrast and geometry tests |

These are qualitative findings, not numeric architecture scores or measured production guarantees.

## 10. Architecture Decisions To Record

- Keep one backend deployment; enforce feature APIs gradually instead of splitting services.
- Make workout persistence plus outbox atomic and account-scoped.
- Only typed candidates that preserve deterministic limits may reach the model.
- Separate decision outcome from advice-generation job status.
- Treat native bundled assets and browser service-worker caches as different deployment concerns.
- Replace snapshot-shaped incremental sync only when a versioned change model/tombstones and tests exist; until then name/document it honestly.
- Enforce each decision with a test, not documentation alone.
