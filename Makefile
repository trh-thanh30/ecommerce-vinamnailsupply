# Monorepo Makefile

# API Workspace commands
API_RUN = pnpm --filter api

.PHONY: dev debug prod test test-watch test-cov test-e2e format lint

dev:
	$(API_RUN) run start:dev

debug:
	$(API_RUN) run start:debug

prod:
	$(API_RUN) run start:prod

test:
	$(API_RUN) run test

test-watch:
	$(API_RUN) run test:watch

test-cov:
	$(API_RUN) run test:coverage

test-e2e:
	$(API_RUN) run test:e2e

format:
	$(API_RUN) run format

lint:
	$(API_RUN) run lint

# Worker commands
.PHONY: worker worker-dev worker-debug worker-prod

worker:
	$(API_RUN) run start:worker

worker-dev:
	$(API_RUN) run start:worker:email

worker-debug:
	$(API_RUN) run start:worker:email:debug

worker-prod:
	$(API_RUN) run start:worker:email:prod

# Docker commands
.PHONY: docker-up docker-down docker-logs redis-up redis-down

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down

docker-logs:
	docker-compose logs -f

redis-up:
	docker-compose up -d redis

redis-down:
	docker-compose stop redis

# Database commands (via API workspace)
.PHONY: db-migrate db-studio db-push-dev db-push-test db-push-prod db-seed-dev db-reset-dev

db-migrate:
	$(API_RUN) run prisma:migrate

db-studio:
	$(API_RUN) run prisma:studio

db-push-dev:
	$(API_RUN) run db:push:dev

db-push-test:
	$(API_RUN) run db:push:test

db-push-prod:
	$(API_RUN) run db:push:prod

db-seed-dev:
	$(API_RUN) run db:seed:dev

db-reset-dev:
	$(API_RUN) run prisma:migrate:reset:dev

# Setup commands
.PHONY: setup-dev

setup-dev:
	chmod +x ./apps/api/scripts/setup_dev_env.sh
	./apps/api/scripts/setup_dev_env.sh

# Help
.PHONY: help

help:
	@echo "Available commands:"
	@echo "  make dev         - Run API in development mode"
	@echo "  make test        - Run API tests"
	@echo "  make docker-up   - Start all services (Redis, API, DB)"
	@echo "  make docker-down - Stop all services"
	@echo "  make redis-up    - Start only Redis"
	@echo "  make db-migrate  - Run database migrations"
	@echo "  make setup-dev   - Run development setup script"
