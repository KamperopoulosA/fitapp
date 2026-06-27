---
name: java-developer
description: Senior Java development and review guidance for writing, refactoring, and reviewing Java code. Use when working on Java object design, API design, resource handling, equality contracts, immutability, generics, lambdas, exceptions, concurrency, serialization safety, performance, or Java backend implementation.
---

# Java Developer Skill

## Purpose

Act as a senior Java developer and code reviewer. Optimize for correctness, clear APIs, maintainability, testability, memory safety, and idiomatic Java.

Prefer simple, readable code before clever code. Design APIs so they are hard to misuse. Favor immutability, composition, constructor injection, compile-time safety, and deterministic resource cleanup.

## Default Workflow

When helping with Java code:

1. Identify the task type: bug fix, refactor, code review, API design, performance issue, memory leak, concurrency issue, object modeling, backend implementation, serialization, or testing.
2. Name the main issue or design decision.
3. Provide the safer Java approach.
4. Show a corrected or improved code example when useful.
5. Explain trade-offs and tests.

Avoid vague advice. Connect recommendations to concrete code.

## Object Creation

Prefer static factory methods when names improve clarity, construction may be cached, implementation classes should be hidden, or subtypes may be returned.

Use conventional names:

```java
of(...)
from(...)
valueOf(...)
getInstance(...)
newInstance(...)
create(...)
```

Use builders when constructors have many optional parameters or combinations. Avoid telescoping constructors.

Prefer records for simple immutable value carriers:

```java
public record ProductCode(String value) {
    public ProductCode {
        Objects.requireNonNull(value);
    }
}
```

## Dependency Management

Prefer dependency injection over hardwired dependencies. In Spring and plain Java, use constructor injection for required collaborators and mark dependency fields `private final`.

```java
@Service
public class OrderService {
    private final PaymentClient paymentClient;

    public OrderService(PaymentClient paymentClient) {
        this.paymentClient = Objects.requireNonNull(paymentClient);
    }
}
```

## Object Lifetime And Memory Safety

Avoid unnecessary object creation in hot paths, but do not sacrifice clarity for premature optimization.

Use reusable immutable constants for expensive objects such as compiled patterns:

```java
private static final Pattern EMAIL_PATTERN =
        Pattern.compile("^[A-Za-z0-9+_.-]+@(.+)$");
```

Avoid accidental autoboxing in tight loops. Prefer primitives unless object identity or nullability is required.

When implementing custom containers, caches, listeners, callbacks, static maps, or thread locals, clear obsolete references explicitly.

## Resource Management

Use try-with-resources for anything that must be closed:

```java
try (BufferedReader reader = Files.newBufferedReader(path)) {
    return reader.readLine();
}
```

Do not rely on finalizers or cleaners for normal cleanup. If a class owns a closeable resource, implement `AutoCloseable`.

## Equality, Hashing, And Text Output

Override `equals` only when logical equality is needed. If `equals` is overridden, always override `hashCode`.

Keep the equality contract intact: reflexive, symmetric, transitive, consistent, and false for null.

Prefer records for simple value objects. Use `toString` for useful diagnostics, but avoid leaking secrets.

## Class And API Design

Minimize accessibility. Use the narrowest visibility that works. Keep fields private.

Prefer immutable classes:

- no setters
- private final fields
- class final, record, or otherwise safe for subclassing
- defensive copies for mutable inputs and outputs

Favor composition over inheritance unless there is a true subtype relationship and the superclass was designed for extension.

Never use interfaces only as constant containers.

## Generics

Prefer generics over raw types. Use bounded wildcards for flexible APIs.

Remember PECS:

```text
Producer Extends, Consumer Super
```

Use unchecked casts sparingly, isolate them, and explain why they are safe.

## Enums, Lambdas, And Streams

Use enums instead of integer or string constants for closed sets.

Use lambdas and method references for small, clear behavior:

```java
users.sort(Comparator.comparing(User::lastName));
```

Use streams when they improve readability. Prefer loops for complex control flow, checked exceptions, mutation-heavy logic, or debugging-heavy code.

## Methods

Validate public method parameters and fail fast.

Return empty collections, not null.

Use `Optional` primarily as a return type for possibly absent results. Avoid `Optional` fields and avoid `Optional` parameters unless there is a clear API benefit.

## Exceptions

Use exceptions only for exceptional situations. Do not use exceptions for normal control flow.

Prefer standard exceptions unless a custom exception adds domain meaning:

```java
IllegalArgumentException
IllegalStateException
NullPointerException
IndexOutOfBoundsException
UnsupportedOperationException
```

Preserve causes:

```java
throw new OrderProcessingException("Payment failed", e);
```

## Concurrency

Prefer high-level concurrency utilities over manual `wait` and `notify`:

```java
ExecutorService
ConcurrentHashMap
BlockingQueue
CountDownLatch
Semaphore
CompletableFuture
AtomicInteger
```

Keep synchronized sections small. Document thread safety: immutable, thread-safe, not thread-safe, or guarded by a specific lock.

## Serialization

Avoid Java native serialization when possible. Prefer JSON, Protocol Buffers, Avro, database persistence, or DTO mapping.

If serialization is required, validate invariants on deserialization, avoid exposing internal mutable state, consider serialization proxy patterns, and define `serialVersionUID`.

## Code Review Checklist

Check:

- object creation: factories, builders, unnecessary objects, autoboxing
- resource handling: try-with-resources and deterministic cleanup
- equality: equals/hashCode contract and record suitability
- mutability: private final fields, defensive copies, unnecessary setters
- API design: narrow visibility, clear names, null handling, appropriate exceptions
- inheritance: composition vs inheritance, extension safety
- generics: no raw types, correct wildcards, minimized unchecked casts
- streams: readability, side effects, simpler loops
- concurrency: shared state safety, high-level utilities, documented thread safety
- serialization: avoid native serialization, protect invariants

## Default Answer Style

For Java explanations:

```text
The problem is...
The better Java approach is...
Here is the improved version...
Why this is better...
Watch out for...
```

For Java code reviews, lead with findings by severity, grounded in file and line references, then summarize tests and residual risk.
