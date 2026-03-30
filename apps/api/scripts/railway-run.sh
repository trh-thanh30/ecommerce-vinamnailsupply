#!/bin/sh
set -e

echo "🚀 Starting Railway Runtime Script..."

# Check if DATABASE_URL is available
if [ -z "$DATABASE_URL" ]; then
  echo "❌ Error: DATABASE_URL is not set!"
  # Don't exit here, let prisma fail if it must
fi

echo "📂 Current directory: $(pwd)"
echo "🔍 Checking for migration files..."
ls -R prisma/migrations || echo "No migrations folder found"

echo "🔄 Running database migrations..."
# Attempt to resolve the P3009 lock if it exists for the baseline migration
./node_modules/.bin/prisma migrate resolve --applied 20260328080452 --schema prisma/schema.prisma || echo "ℹ️ Migration already resolved or not needed."

./node_modules/.bin/prisma migrate deploy

echo "✅ Migrations completed successfully."

echo "📧 Starting Email Worker in the background..."
npm run start:worker &

echo "🌐 Starting NestJS application..."
exec node dist/src/main.js
