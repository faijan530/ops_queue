# Ops Queue

A small full-stack application for managing operational requests
and assigning them to agents based on skills, priority and capacity.

## Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma ORM
- Zod
- Vitest

## Features

- Persistent request and agent data
- Automatic seed data initialization
- Request creation with input validation
- Priority and assignment filters
- Deterministic request assignment
- Unassigned reason tracking
- Responsive queue interface
- Automated tests

## Local Setup

Prerequisites:

- Node.js
- npm
- Local PostgreSQL instance

Clone the repository:

```bash
git clone https://github.com/faijan530/ops_queue.git
cd ops_queue
npm ci
```

Create a PostgreSQL database named `ops_queue`.

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ops_queue?schema=public"
```

Apply migrations and generate the Prisma client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the application:

```bash
npm run dev
```

Open http://localhost:3000.

The supplied seed data is initialized automatically when the
application first accesses the database.

## API Endpoints

| Method | Endpoint             | Description                           |
| ------ | -------------------- | ------------------------------------- |
| GET    | /api/agents          | List agents                           |
| GET    | /api/requests        | List requests with assignment details |
| POST   | /api/requests        | Create a new request                  |
| POST   | /api/assignments/run | Run automatic assignment              |

## Assignment Rules

Requests are processed by priority, creation timestamp and ID.

Only unassigned requests are considered. An agent must have the
required skill and sufficient remaining capacity.

The eligible agent with the highest remaining capacity after
assignment is selected. Ties are resolved using the lowest agent ID.

If assignment is not possible, the request remains visible with
either `no_matching_skill` or `no_capacity`.

Existing assignments are never modified by subsequent runs.

## Testing

Run automated tests:

```bash
npm test
```

Run linting and production build:

```bash
npm run lint
npm run build
```

Tests cover skill matching, capacity limits, ordering, tie-breaking,
existing assignments, idempotent reruns and request validation.

## Design Notes

PostgreSQL was selected as a local persistent data store.
The data model contains two entities: Agent and Request.
An agent can have multiple assigned requests.

Remaining capacity is calculated from existing assignments
rather than stored as a separate database field.

Assignment logic is separated from the API and database layer
so it can be tested independently. Database updates are performed
inside a transaction to protect against conflicting assignment runs.

Seed records are inserted using their original IDs. Duplicate
records are skipped so existing data is preserved.

The application assumes that assigned requests continue to consume
agent capacity, as specified in the assessment.

With more time, I would add integration tests for database
persistence and concurrent API requests.

## Screenshot

![Ops Queue](screenshot.png)

## Completion

Time spent: [6 hours]

Incomplete items: [None]
