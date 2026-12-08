# Working on this project

These are the rules I follow when making changes. They keep the codebase small, safe and easy to review.

## Workflow

- **Small steps.** One feature or fix per branch and pull request. If a PR is hard to review in ten minutes, split it.
- **Tests first where it matters.** Business rules (money, permissions, validation, data sent to the AI provider) get a failing unit test before the code that makes it pass.
- **CI must be green** before merging: formatting, lint, typecheck, unit tests, build and end-to-end tests.
- **Branch names:** `feat/…`, `fix/…`, `chore/…`, `docs/…`, `test/…`.
- **Commit messages:** short imperative summary line, e.g. `Add donation form validation`.

## Code rules

- **Money is integer cents.** Amounts are stored as `Int` (`amountCents`) and only formatted to dollars at the edge, in the UI. Never use floats for money.
- **No secrets in code.** Configuration comes from environment variables. `.env` files are git-ignored; `.env.example` documents every variable with safe placeholder values.
- **Validate at the boundary.** Every form and server action parses its input with a schema before touching the database.
- **Check permissions on the server.** Hiding a button is not access control. Every mutation checks the user's role.
- **No personal data in logs.** Use the logger in `src/lib/logger.ts`, which redacts emails, phone numbers and known personal fields.
- **Database changes go through migrations.** Edit `prisma/schema.prisma`, run `npm run db:migrate -- --name <change>`, and commit the generated migration. CI runs `npm run db:check` to make sure the migrations and the schema never drift apart.
- **Accessible by default.** Every input has a label, everything works with a keyboard, and colour is never the only signal.

## Local checks

```bash
npm run format
npm run lint
npm run typecheck
npm test

# end-to-end and accessibility tests (needs a seeded database and a build)
npm run build
npm run test:e2e
```
