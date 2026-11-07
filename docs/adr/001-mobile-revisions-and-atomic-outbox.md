# ADR-001: Immutable Revisions And Atomic Device Writes

Status: accepted, 2026-10-31.

## Drivers

Priorities are data integrity, offline availability, account isolation and mobile
usability. A workout must mean what it meant when started, even if its routine
was edited twice before the device could sync.

## Decision

Keep the existing modular monolith and REST endpoints. Persist an immutable
routine revision per save and snapshot it into the session. Local workout state
and causal outbox records share one IndexedDB transaction. Server mutation
receipts share the business transaction. Per-account database locking protects
concurrent replay across API instances, not only threads in one JVM.

## Consequences

We gain restart recovery and reliable lost-response retries. We pay for revision
storage, dependency management and explicit recovery workflows. The user lock
serializes one account's replay and can include the bounded AI finish latency.
Different accounts remain independently processable. Large queues and revision
retention need measurement before introducing pruning; never prune pending work.

## Alternatives

Mutable routine references corrupt delayed history. Separate snapshot/outbox
writes permit partial saves. Server-only writes fail in poor connectivity.
In-memory locks do not protect multiple backend instances.

## Fitness Functions

MobileContractsIntegrationTest verifies old-revision replay after an edit.
PostgresMigrationValidationTest verifies concurrent duplicate replay and upgrade
from V12. offlineDb.test verifies abort/no memory-only success. recovery.test
verifies multiple revision rewiring. Browser E2E verifies two offline workouts,
PIN restart and official reconciliation.

## Variance

Legacy v1/v2 payloads retain documented defaults. Uncertain identity/ownership
conversion pauses in recovery. localStorage remains a compatibility mirror and
must not become the success criterion for new writes.
