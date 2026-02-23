# Prisma Database

This directory contains the Prisma schema and database related scripts.

## Files

- **[schema.prisma](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/prisma/schema.prisma)**: The main database schema definition, including models for Users, sessions, etc.
- **[seed.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/prisma/seed.ts)**: Database seeding script to populate initial data (e.g., admin user, roles).

## Commands

- `npx prisma generate`: Generate the Prisma client.
- `npx prisma migrate dev`: Create and run a new migration.
- `npx prisma studio`: Open the Prisma database GUI.
