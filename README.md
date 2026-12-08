# Mini CRM

A contact and donor CRM for small nonprofits. Staff can keep track of supporters, record gifts and notes, see giving trends on a dashboard, and get a short **AI summary** of any supporter's history with a suggested next step.

Built with **Next.js 16 (App Router), TypeScript, PostgreSQL + Prisma, Tailwind CSS**, tested with **Vitest** and **Playwright + axe**, and checked on every pull request by **GitHub Actions**.

**Live demo: [mini-crm-ai.vercel.app](https://mini-crm-ai.vercel.app)**. Sign in as `admin@example.com` or `viewer@example.com` with the password `demo-password`.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Contacts, donations, notes and tags**: search, tag filters, pagination, archive instead of delete
- **Contact timeline**: gifts and notes on one line, grouped by year, with lifetime totals
- **Dashboard**: 12-month total compared with the year before, donations by month, totals by campaign, and a rule-based **"who to follow up with"** list
- **AI summary with guardrails**: a summary, next step and priority for any contact. Only the data it needs is sent, the output is validated, and nothing personal is logged
- **Roles**: Admin (read and write) and Viewer (read only), enforced on the server
- **Accessibility**: labelled inputs, linked error messages, skip link, keyboard-reachable chart with a table view, WCAG AA colour contrast, automated axe checks in CI

| Contact page                                  | Contacts list                                   |
| --------------------------------------------- | ----------------------------------------------- |
| ![Contact page](docs/screenshots/contact.png) | ![Contacts list](docs/screenshots/contacts.png) |

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React Server + Client Components"]
    subgraph Next["Next.js app (Vercel or Node)"]
        Proxy["proxy.ts<br/>signed-out redirect"]
        Pages["Server Components<br/>pages and queries"]
        Actions["Server Actions<br/>Zod validation + role checks"]
        Insights["Insights module<br/>minimize, call, validate, fall back"]
        Logger["Logger<br/>redacts personal data"]
    end
    DB[("PostgreSQL<br/>Prisma migrations")]
    LLM["OpenAI-compatible API<br/>(optional)"]

    Browser --> Proxy --> Pages
    Browser -- form posts --> Actions
    Pages --> DB
    Actions --> DB
    Actions --> Insights
    Insights -- "gift dates, amounts, scrubbed notes only" --> LLM
    Insights --> DB
    Actions --> Logger
    Insights --> Logger
```

### Data model

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Note : writes
    Contact ||--o{ Donation : gives
    Contact ||--o{ Note : has
    Contact ||--o{ ContactTag : tagged
    Tag ||--o{ ContactTag : used_by
    Contact ||--o| ContactInsight : summarized_by

    Donation {
        int amountCents
        char currency
        date receivedOn
        enum method
    }
    Session {
        string id "SHA-256 of cookie token"
        datetime expiresAt
    }
```

### Project layout

```
prisma/              schema, versioned SQL migrations, seed data
src/app/             routes: login, dashboard, contacts (+ server actions)
src/components/      forms, charts, contact UI
src/lib/auth/        password hashing, sessions, permissions
src/lib/contacts/    validation schemas, queries, timeline
src/lib/dashboard/   metrics and follow-up rules (pure, unit tested)
src/lib/insights/    AI summary: input minimization, prompt, output validation, providers
e2e/                 Playwright end-to-end and accessibility tests
```

## Running it locally

You need **Node 22+** and **PostgreSQL 14+** (or Docker).

```bash
# 1. Start Postgres (or use your own)
docker run --name crm-db -e POSTGRES_USER=crm -e POSTGRES_PASSWORD=crm -e POSTGRES_DB=crm -p 5432:5432 -d postgres:16

# 2. Install and configure
npm install
cp .env.example .env

# 3. Create the tables and load demo data
npm run db:deploy
npm run db:seed

# 4. Start the app
npm run dev
```

Open http://localhost:3000 and sign in as either demo user. Both use the password `demo-password` unless you set `SEED_ADMIN_PASSWORD` / `SEED_VIEWER_PASSWORD`:

| Role   | Email                |
| ------ | -------------------- |
| Admin  | `admin@example.com`  |
| Viewer | `viewer@example.com` |

**AI summaries** work without any setup: with no `AI_API_KEY` they use a rules-based summary. To use a model, set `AI_API_KEY`, `AI_MODEL` and optionally `AI_BASE_URL` (any OpenAI-compatible API).

### Tests

```bash
npm test            # unit tests (Vitest)
npm run build
npm run test:e2e    # end-to-end + accessibility (Playwright + axe), needs a seeded database
```

| Script                                  | What it does                                            |
| --------------------------------------- | ------------------------------------------------------- |
| `npm run db:migrate -- --name x`        | Create a new migration after editing `schema.prisma`    |
| `npm run db:check`                      | Fail if migrations and schema have drifted (runs in CI) |
| `npm run lint` / `typecheck` / `format` | ESLint (no warnings allowed), TypeScript, Prettier      |

## Deployment

The live demo runs on **Vercel** with a **Neon Postgres** database added through the Vercel Marketplace.

1. Import the repo into Vercel and connect a Neon database to the project. The integration sets `DATABASE_URL` (pooled, used by the app) and `DATABASE_URL_UNPOOLED` (direct, used for migrations).
2. Add `SEED_ADMIN_PASSWORD` and `SEED_VIEWER_PASSWORD`. For a public demo, also add `NEXT_PUBLIC_DEMO_MODE=true` and `SEED_ON_DEPLOY=true`.
3. Deploy. `scripts/vercel-build.sh` runs `prisma migrate deploy`, loads the demo data if `SEED_ON_DEPLOY=true`, and then runs `next build`. Every push to `main` deploys again.

`/api/health` returns `200` when the app can reach the database, for uptime checks.

## How the AI summary is kept safe

| Concern                   | Approach                                                                                                                                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Only send what's needed   | Names, email, phone, organization and city are never sent. Notes are scrubbed of emails, phone numbers and the contact's own name, and capped at 10 notes of 500 characters each. Unit tests check the exact payload. |
| Prompt injection in notes | Notes are sent inside a `<data>` block and the system prompt says to treat them as data. The strict output checks limit what a successful injection could do.                                                         |
| Validate the output       | It must be JSON with exactly `summary`, `nextStep` and `priority`, within length limits, and with no emails, phone numbers or links.                                                                                  |
| Failures                  | 15-second timeout, one retry, then a rules-based summary. The page never breaks.                                                                                                                                      |
| Logs                      | Logs hold only the provider, attempt number, duration and error name. Never the prompt or the response.                                                                                                               |
| Cost                      | The result is cached with a hash of the input and reused when nothing has changed. Each user can generate 10 summaries every 10 minutes.                                                                              |
| Trust                     | The UI labels model-written text and asks staff to check it before acting on it.                                                                                                                                      |

## Decisions and trade-offs

- **Money is integer cents.** Amounts are parsed from text into whole cents (no `parseFloat`) and formatted only in the UI, so `19.99` can never become `1998.99…`.
- **Database sessions instead of JWTs.** Sign-out and revocation take effect immediately. Only a hash of the token is stored. The trade-off is one indexed lookup per request.
- **Archive, don't delete.** Donations use `ON DELETE RESTRICT`, so giving history can't be lost by accident.
- **Server-side authorization.** Every server action calls `requirePermission`. Hiding buttons is for usability, not security.
- **Custom SVG chart instead of a library.** Two simple charts didn't justify a dependency, and building them gave full control over keyboard access, the table view and contrast.
- **In-memory rate limiting.** Fine for a single instance. With several instances I'd move it to Redis (e.g. Upstash).
- **Rule-based follow-ups and fallback summaries.** They are predictable, free and testable. The model adds wording, but the app works without it.

## What I'd do next

- Audit log of who changed what, shown on the contact page
- CSV import and export for contacts and donations
- Recurring donation schedules and tax receipts
- Inviting users and managing roles in the app (today users are seeded)
- Background job for summaries, plus streaming the model response
- Postgres full-text search once the contact list grows

## License

MIT
