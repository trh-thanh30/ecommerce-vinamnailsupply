# 🐚 Automation Scripts

A collection of utility scripts designed to automate environment setup, maintenance, and testing, ensuring a consistent developer experience across the team.

## 🚀 Key Automation Features

### 💻 Environment Initialization

- **Automated `.env` Setup**: Automatically clones `.env.example` if no local environment file is detected.
- **One-Command Setup**: `setup_dev_env.sh` handles Docker containers, Prisma generation, and DB seeding in one go.

### 🧹 Maintenance & Cleanup

- **Deep Clean**: `clear_dev_env.sh` safely removes database volumes, dist folders, and temporary logs.
- **Worker Management**: `start-email-worker.js` provides a dedicated entry point for background processing nodes.

---

## 📖 Script Usage Examples

### Full Development Setup

```bash
# Set up everything needed for local development
./scripts/setup_dev_env.sh
```

### Cleaning Up the Environment

```bash
# Warning: This will reset your local database!
./scripts/clear_dev_env.sh
```

### Running Module-Specific Tests

```bash
# Run a specific suite for the users module
./scripts/test_users_module.sh
```

### Auditing Invoice Data

Generate a read-only invoice lifecycle report against development:

```bash
pnpm --filter @repo/api run invoice:audit:dev
```

Use `--output <path>` to create a JSON report and `--fail-on-blockers` in CI or
deployment checks. The command intentionally has no apply/cleanup mode. See
[`docs/invoice-production-rollout.md`](../../../docs/invoice-production-rollout.md)
for the production procedure.

Production does not require Node.js, pnpm, or source code on the VPS. The
compiled command is included in the API migration/tools image and exposed as
the `invoice-audit` one-shot service in `docker-compose.deploy.yml`.
