# Workout Tracker

A full-stack workout tracking app. Users can sign up / log in, manage exercises, and log workouts with sets (weight, reps, RPE).

## Tech stack

- **Client** — React 19, React Router 7, TypeScript, Vite (`client/`)
- **Server** — NestJS 11, PostgreSQL (raw `pg` Pool), JWT auth (`server/`)
- **Database** — PostgreSQL, schema managed via SQL migrations in `server/migrations/`

## Prerequisites

- **Node.js** 22+
- **pnpm** 11 (`npm install -g pnpm@11`)
- **PostgreSQL** 16 running locally (or reachable via the `DB_*` variables)

## Run (development)

Install dependencies and configure the server and client:

```bash
cd server && pnpm install && cp .env.example .env && cd ..
cd client && pnpm install && cp .env.example .env && cd ..
```

Create the database and apply migrations:

```bash
cd server
pnpm migrate:up   # apply pending migrations (needs DATABASE_URL)
```

Start the API and the web client in separate terminals:

```bash
cd server && pnpm start:dev
cd client && pnpm dev
```

- Web client: http://localhost:5173
- API server: http://localhost:3000 (docs at http://localhost:3000/docs)
- Postgres: `localhost:5432`

Edit files under `client/` or `server/` and each dev server reloads.

### Database migrations

Schema changes live in `server/migrations/` and are applied with
[node-pg-migrate](https://salsita.github.io/node-pg-migrate/). To work on
migrations:

```bash
cd server
pnpm migrate:create add-some-column   # create a new timestamped .sql file
pnpm migrate:up                       # apply pending (needs DATABASE_URL)
pnpm migrate:down                     # roll back the last one
```

## Scripts

### Server (`server/`)

| Command              | Description                        |
| -------------------- | ---------------------------------- |
| `pnpm run start:dev` | Watch mode dev server              |
| `pnpm run build`     | Compile to `dist/`                 |
| `pnpm run lint`      | ESLint                             |
| `pnpm test`          | Unit tests (Jest)                  |
| `pnpm run test:e2e`  | E2E tests (Jest + Supertest)       |
| `pnpm run start:prod`| Run compiled build                 |
| `pnpm migrate:up`    | Apply pending migrations           |
| `pnpm migrate:down`  | Roll back the last migration       |
| `pnpm migrate:create`| Create a new migration file        |

### Client (`client/`)

| Command          | Description                    |
| ---------------- | ------------------------------ |
| `pnpm dev`       | Vite dev server                |
| `pnpm build`     | Type-check + production build  |
| `pnpm lint`      | ESLint                         |
| `pnpm preview`   | Preview the production build   |

## Configuration

The server reads environment variables from `.env` (see `server/.env.example`):

| Variable     | Default                         | Description              |
| ------------ | ------------------------------- | ------------------------ |
| `PORT`       | `3000`                          | API port                 |
| `CLIENT_URL` | `http://localhost:5173`         | CORS origin              |
| `DB_HOST`    | `localhost`                     | PostgreSQL host          |
| `DB_PORT`    | `5432`                          | PostgreSQL port          |
| `DB_USER`    | `postgres`                      | PostgreSQL user          |
| `DB_PASS`    | `postgres`                      | PostgreSQL password      |
| `DB_NAME`    | `workout_tracker`               | Database name            |
| `DATABASE_URL` | — (see `server/.env.example`) | Connection string used by `node-pg-migrate` |
| `JWT_SECRET` | — (required)                    | JWT signing secret; at least 32 characters in production |
| `NODE_ENV`   | `development`                   | Set to `production` in deploys; also hides `/docs` |
| `SWAGGER_ENABLED` | `false`                     | Set to `true` to expose API docs when `NODE_ENV=production` |

The client uses `VITE_API_URL` (defaults to `http://localhost:3000`) to reach the API.

## Project structure

```
.
├── client/                 # React + Vite frontend
│   └── src/
│       ├── api/            # HTTP layer (auth, workouts, exercises)
│       ├── components/     # Reusable UI components
│       ├── context/        # Auth context/provider
│       ├── pages/          # Login, Signup, Dashboard, Exercises, Workouts
│       └── utils/          # Validators and formatters
└── server/                 # NestJS backend
    ├── migrations/         # SQL migrations
    └── src/
        ├── modules/
        │   ├── auth/       # Signup/login, JWT strategy
        │   ├── workouts/   # Workouts + sets
        │   ├── exercises/  # Exercise catalog
        │   └── db/         # pg Pool provider
        └── main.ts         # Bootstrap, CORS, validation
```

## API overview

All endpoints except `/auth/*` require a `Bearer` JWT.

| Method | Endpoint                      | Description                    |
| ------ | ----------------------------- | ------------------------------ |
| POST   | `/auth/signup`                | Create an account              |
| POST   | `/auth/login`                 | Log in, returns JWT            |
| GET    | `/exercises`                  | List exercises                 |
| POST   | `/exercises`                  | Create an exercise             |
| GET    | `/workouts`                   | List user's workouts           |
| POST   | `/workouts`                   | Create a workout               |
| GET    | `/workouts/:id`               | Get a workout with its sets    |
| POST   | `/workouts/:id/sets`          | Add a set to a workout         |
| PATCH  | `/sets/:id`                   | Update a set                   |
| DELETE | `/sets/:id`                   | Delete a set                   |

### Interactive API docs

Swagger UI is served at `/docs`, with the raw OpenAPI spec at `/docs-json` and
`/docs-yaml`. Docs are visible whenever `NODE_ENV` is not `production`; in
production they stay hidden unless `SWAGGER_ENABLED=true`.

## Tests

```bash
# server — e2e (requires a running Postgres with migrations applied)
cd server && pnpm run test:e2e

# server — unit tests (no specs yet, exits 0)
cd server && pnpm test

# build + lint
cd server && pnpm run build && pnpm run lint
cd client && pnpm build && pnpm lint
```
