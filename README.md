# DDD PoC — Ticketing platform

A small but complete demo of **Clean Architecture / Domain-Driven Design in TypeScript**, built on the kind of stack you'd actually ship: **Next.js** (API), **PostgreSQL + Drizzle**, **Kafka** (event bus), **BullMQ + Redis** (durable jobs with retry/backoff), and a hand-rolled **circuit breaker**.

It models three aggregates — **Users**, **Events**, and **Tickets** — and demonstrates the patterns that make this style pay off.

---

## Why this architecture? (what the demo proves)

| Concern | Where it lives | What it buys you |
| --- | --- | --- |
| **Business rules** | `domain/` entities & value objects | Invariants enforced in one place, framework-free. `user.isDisabled()`, `event.isPublished()`, `ticket.isValid()`. |
| **Use-case orchestration** | `application/services` | Coordinate domain + repos + events. No HTTP/DB/Kafka knowledge. |
| **Swappable persistence** | `infrastructure/persistence` + a factory | Flip one env var to switch **Postgres ⇄ JSON-on-disk**. Nothing above the repository port changes. |
| **Side effects, decoupled** | Kafka → BullMQ bridge | Create user → external API sync. Publish/update event → backend recompute. Issue ticket → PDF generation. |
| **Resilience** | BullMQ retries + circuit breaker | Transient failures retried with backoff; a down dependency trips the breaker and fails fast. |

The **dependency rule** points inward: `interface → application → domain`, and `infrastructure` implements ports declared by inner layers. The domain depends on nothing.

---

## Layout

```
src/
  domain/                     # Pure business model — no framework imports
    shared/                   #   AggregateRoot, DomainEvent, errors, VOs (Email, PhoneNumber)
    user/  event/  ticket/    #   entity + repository PORT + events per aggregate
  application/
    ports/                    # EventBus, ExternalUserApi, PdfGenerator (interfaces)
    services/                 # UserService, EventService, TicketService (use cases)
    handlers/                 # event-driven use cases run by the worker
    dto.ts                    # output DTOs (toUserDto / isDisabled etc.)
  infrastructure/
    persistence/sql/          # Drizzle schema, mappers, SQL repositories
    persistence/json/         # JSON records, mappers, file-backed repositories
    persistence/factory.ts    # <-- the PERSISTENCE swap point
    messaging/kafka/          # KafkaEventBus (implements EventBus port)
    messaging/bullmq/         # queues + Redis connection
    external/                 # mock external API + stub PDF generator (flaky)
    resilience/               # circuit breaker
  interface/http.ts           # the only layer that knows about HTTP (error->status)
  composition/container.ts    # composition root for the web process
  app/api/...                 # Next.js route handlers (thin entry points)
  worker/                     # Kafka consumer + BullMQ workers (separate process)
scripts/seed.ts               # seed a user + published event
```

---

## Setup

Prereqs: Node 24, pnpm, Docker, and your local Postgres.

```bash
pnpm install
cp .env.example .env          # adjust DATABASE_URL to your local Postgres
createdb dddpoc               # or: psql -c 'create database dddpoc'

pnpm infra:up                 # Kafka + Redis (+ Kafka UI on :8080)
pnpm db:generate              # generate the SQL migration
pnpm db:migrate               # apply it
pnpm seed                     # optional: seed sample data
```

Run the two processes (separate terminals):

```bash
pnpm dev                      # Next.js API on http://localhost:3000
pnpm worker                   # Kafka consumer + BullMQ workers
```

---

## The persistence switch

The whole point of the repository port. In `.env`:

```bash
PERSISTENCE=sql     # Drizzle + Postgres
# or
PERSISTENCE=json    # writes ./.data/{users,events,tickets}.json
```

`createRepositories()` in `infrastructure/persistence/factory.ts` is the only code that reads this. Services, domain, routes, and the worker are identical either way — that's the proof. (Use `json` mode to poke around without a database; `cat .data/users.json`.)

---

## Demo flows (curl)

```bash
# 1) Create a user  -> emits user.registered -> Kafka -> BullMQ "user-sync" job
#    -> mock external API call (watch the worker log; it randomly fails & retries)
curl -sX POST localhost:3000/api/users -H 'content-type: application/json' \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","phone":"+33 1 23 45 67 89"}'

# Bad email / phone are rejected by the value objects (HTTP 422 / 400):
curl -sX POST localhost:3000/api/users -H 'content-type: application/json' \
  -d '{"name":"X","email":"nope","phone":"123"}'

# 2) Create + publish an event (publish emits event.published)
curl -sX POST localhost:3000/api/events -H 'content-type: application/json' \
  -d '{"title":"Clean Architecture Live","organizerId":"<USER_ID>","startsAt":"2026-12-01T20:00:00.000Z","capacity":100}'
curl -sX POST localhost:3000/api/events/<EVENT_ID>/publish

# 3) Update the event -> event.updated -> Kafka -> "event-recompute" job
curl -sX PATCH localhost:3000/api/events/<EVENT_ID> -H 'content-type: application/json' \
  -d '{"capacity":150}'

# 4) Issue a ticket -> ticket.issued -> Kafka -> "pdf-generate" job
#    Refused unless the event is published & upcoming & not sold out, and the user is enabled.
curl -sX POST localhost:3000/api/tickets -H 'content-type: application/json' \
  -d '{"eventId":"<EVENT_ID>","ownerId":"<USER_ID>","priceCents":2500}'
#    -> a stub PDF appears in ./storage/pdfs/<ticketId>.pdf.txt

# 5) Lifecycle helpers
curl -sX POST localhost:3000/api/tickets/<TICKET_ID>/use      # check-in (only if valid)
curl -sX POST localhost:3000/api/tickets/<TICKET_ID>/refund
curl -sX POST localhost:3000/api/users/<USER_ID>/disable
```

---

## Event-driven pipeline

```
HTTP route ─► Service ─► aggregate.record(event) + repo.save()
                       └─► EventBus.publish()  ──►  Kafka topic (user.registered, ...)
                                                        │
                              Kafka consumer (worker) ──┘
                                   └─► enqueue BullMQ job (idempotent by aggregateId)
                                          └─► Worker runs application handler
                                                 └─► external API / PDF gen
                                                        (circuit breaker + retry/backoff)
```

- **Kafka** is the event log / fan-out. Topic = event name.
- **BullMQ** owns *durable execution*: jobs persisted in Redis, **5 attempts, exponential backoff**, failed jobs land in the failed set (dead-letter).
- **Circuit breaker** (`resilience/circuit-breaker.ts`) wraps each flaky downstream: after 3 consecutive failures it opens for 10s and fails fast, then half-opens to probe recovery.

Tune `EXTERNAL_API_FAILURE_RATE` in `.env` (default `0.4`) to make retries and the breaker visible in the worker logs. Watch messages flow in the Kafka UI at http://localhost:8080.

---

## Commands

| Command | What |
| --- | --- |
| `pnpm dev` | Next.js API |
| `pnpm worker` | Kafka consumer + BullMQ workers |
| `pnpm infra:up` / `infra:down` | Kafka + Redis via Docker |
| `pnpm db:generate` / `db:migrate` / `db:studio` | Drizzle migrations / studio |
| `pnpm seed` | seed sample data (respects `PERSISTENCE`) |
| `pnpm typecheck` | `tsc --noEmit` |
```
