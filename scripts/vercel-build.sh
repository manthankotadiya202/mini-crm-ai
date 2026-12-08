#!/bin/sh
# Build used by Vercel: apply migrations, optionally load demo data, then build Next.js.
set -e

npx prisma migrate deploy

# Demo deployments only. The seed is idempotent: it upserts the demo users
# and skips contacts that already exist.
if [ "$SEED_ON_DEPLOY" = "true" ]; then
  npx prisma db seed
fi

npx next build
