#!/bin/sh
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

if [ -n "$BOOTSTRAP_USERNAME" ] && [ -n "$BOOTSTRAP_PASSWORD" ]; then
  echo "Ensuring bootstrap account exists..."
  npx tsx scripts/create-user.ts --if-missing "$BOOTSTRAP_USERNAME" "$BOOTSTRAP_PASSWORD" || true
fi

echo "Starting Expenso..."
exec npm start
