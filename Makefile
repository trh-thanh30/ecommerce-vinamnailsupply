# Application commands
.PHONY: dev debug prod dev-full dev-be test test-api-dev test-api-prod test-watch test-cov test-e2e test-users-dev test-users-test test-users-prod benchmark-smoke benchmark-load benchmark-load-100 benchmark-load-500 benchmark-load-1000 benchmark-stress benchmark-spike format lint build

dev:
	npm run start:dev

debug:
	npm run start:debug

# Pull required images and start DB + Redis, then run the API
dev-be:
	@echo "🚀 Pulling required Docker images..."
	docker pull postgres:15-alpine || true
	docker pull redis:alpine || true
	@echo "📦 Starting Postgres + Redis..."
	docker compose -f docker-compose.dev.yml up db redis -d
	@echo "⏳ Waiting for services to be healthy..."
	sleep 5
	@echo "✅ Services ready! Starting API..."
	cd apps/api && npm run start:dev

prod:
	npm run start:prod

build:
	npm run build

test:
	npm run test

test-api-dev:
	pnpm run test:api:dev

test-api-prod:
	pnpm run test:api:prod

test-watch:
	npm run test:watch

test-cov:
	npm run test:coverage

test-e2e:
	npm run test:e2e

test-users-dev:
	npm run test:users:dev

test-users-test:
	npm run test:users:test

test-users-prod:
	npm run test:users:prod

benchmark-smoke:
	pnpm benchmark:smoke

benchmark-load:
	pnpm benchmark:load

benchmark-load-100:
	pnpm benchmark:load:100

benchmark-load-500:
	pnpm benchmark:load:500

benchmark-load-1000:
	pnpm benchmark:load:1000

benchmark-stress:
	pnpm benchmark:stress

benchmark-spike:
	pnpm benchmark:spike

format:
	npm run format

lint:
	npm run lint

# Tailwind commands
.PHONY: tw-dev tw-build tw-build-dev tw-clean tw-purge

tw-dev:
	npm run tw:dev

tw-build:
	npm run tw:build

tw-build-dev:
	npm run tw:build:dev

tw-clean:
	npm run tw:clean

tw-purge:
	npm run tw:purge

# Full development (NestJS + Tailwind)
dev-full:
	npm run dev:full

# Full build commands (Tailwind + NestJS)
.PHONY: build-full build-full-dev

build-full:
	npm run build:full

build-full-dev:
	npm run build:full:dev

# Docker commands
.PHONY: docker-dev-up docker-dev-down docker-prod-up docker-prod-down docker-build docker-build-no-cache docker-logs docker-logs-app docker-logs-db docker-ps docker-clean docker-debug docker-shell docker-clean-project

# Redis commands
.PHONY: redis-up redis-down redis-cli redis-flush redis-logs

docker-dev-up:
	docker-compose -f docker-compose.dev.yml --env-file .env.development up -d

docker-dev-down:
	docker-compose -f docker-compose.dev.yml --env-file .env.development down

docker-prod-up:
	docker-compose --env-file .env.production up -d

docker-prod-down:
	docker-compose --env-file .env.production down

docker-build:
	@echo "🔨 Building production Docker image..."
	docker build -f apps/api/Dockerfile --target runner -t ecommerce-api:latest .

docker-build-no-cache:
	@echo "🔨 Building production Docker image (no cache)..."
	docker build --no-cache -f apps/api/Dockerfile --target runner -t ecommerce-api:latest .

docker-logs:
	docker-compose --env-file .env.production logs -f

docker-logs-app:
	docker-compose --env-file .env.production logs -f app

docker-logs-db:
	docker-compose --env-file .env.production logs -f db

docker-ps:
	docker-compose --env-file .env.production ps

docker-clean:
	docker system prune -f
	docker volume prune -f
	docker image prune -f

docker-clean-project:
	@echo "🧹 Cleaning project Docker resources..."
	docker-compose -f docker-compose.dev.yml --env-file .env.development down -v || true
	docker-compose --env-file .env.production down -v || true
	docker image rm pos-system:latest 2>/dev/null || true
	@echo "✅ Project Docker resources cleaned!"

docker-debug:
	@echo "🔍 Debugging Docker container permissions..."
	docker-compose --env-file .env.production exec app ls -la /app/
	docker-compose --env-file .env.production exec app whoami
	docker-compose --env-file .env.production exec app id

docker-shell:
	@echo "🐚 Opening shell in app container..."
	docker-compose --env-file .env.production exec app sh

redis-up:
	@echo "🟥 Starting Redis..."
	docker compose -f docker-compose.dev.yml up redis -d
	@echo "✅ Redis started on port 6379"

redis-down:
	@echo "🛑 Stopping Redis..."
	docker compose -f docker-compose.dev.yml stop redis

redis-cli:
	@echo "🔌 Connecting to Redis CLI..."
	docker exec -it ecommerce-redis redis-cli -a $${REDIS_PASSWORD:-redis_password_123}

redis-flush:
	@echo "🗑️  Flushing all Redis keys..."
	@read -p "Are you sure? Type 'yes' to continue: " confirm && [ "$$confirm" = "yes" ]
	docker exec -it ecommerce-redis redis-cli -a $${REDIS_PASSWORD:-redis_password_123} FLUSHALL
	@echo "✅ Redis flushed!"

redis-logs:
	docker compose -f docker-compose.dev.yml logs -f redis

# Production deployment
.PHONY: deploy-prod deploy-prod-build deploy-prod-restart deploy-prod-migrate deploy-prod-seed

deploy-prod:
	@echo "🚀 Deploying to production..."
	$(MAKE) docker-build
	$(MAKE) docker-prod-down
	$(MAKE) docker-prod-up
	@echo "⏳ Waiting for services to be ready..."
	sleep 10
	$(MAKE) deploy-prod-migrate
	@echo "✅ Production deployment complete!"

deploy-prod-build:
	@echo "🔨 Building and deploying to production..."
	$(MAKE) docker-build-no-cache

deploy-prod-restart:
	@echo "🔄 Restarting production services..."
	$(MAKE) docker-prod-down
	$(MAKE) docker-prod-up
	@echo "✅ Production services restarted!"

deploy-prod-migrate:
	@echo "📊 Running production database migrations..."
	docker-compose --env-file .env.production exec app npm run db:push:prod
	@echo "✅ Database migrations complete!"

deploy-prod-seed:
	@echo "🌱 Running create-only production seed..."
	docker-compose --env-file .env.production exec app npm run db:seed:prod
	@echo "✅ Production seed complete!"

# Database commands
.PHONY: db-migrate db-studio db-push-dev db-push-test db-push-prod db-seed-dev db-seed-test db-seed-prod db-reset-dev db-reset-force

db-migrate:
	npm run prisma:migrate

db-studio:
	npm run prisma:studio

db-push-dev:
	npm run db:push:dev

db-push-test:
	npm run db:push:test

db-push-prod:
	npm run db:push:prod

db-seed-dev:
	npm run db:seed:dev

db-seed-test:
	npm run db:seed:test

db-seed-prod:
	npm run db:seed:prod

db-reset-dev:
	npm run prisma:migrate:reset:dev

db-reset-force:
	npm run prisma:migrate:reset:force

# Script commands
.PHONY: script-setup-dev script-setup-test script-setup-prod script-clear-dev script-health-prod script-fix-permissions

script-setup-dev:
	chmod +x ./scripts/setup_dev_env.sh
	./scripts/setup_dev_env.sh

script-setup-test:
	chmod +x ./scripts/setup_test_env.sh
	./scripts/setup_test_env.sh

script-setup-prod:
	chmod +x ./scripts/setup_prod_env.sh
	./scripts/setup_prod_env.sh

script-clear-dev:
	chmod +x ./scripts/clear_dev_env.sh
	./scripts/clear_dev_env.sh

script-health-prod:
	chmod +x ./scripts/health-check-prod.sh
	./scripts/health-check-prod.sh

# Docker Hub deployment commands
.PHONY: deploy-pull deploy-up deploy-down deploy-restart deploy-logs deploy-ps deploy-generate deploy-migrate deploy-seed deploy-backup deploy-prune docker-login docker-pull-images
.PHONY: prod-login prod-pull prod-up prod-down prod-restart prod-logs prod-ps prod-generate prod-migrate prod-seed prod-deploy prod-deploy-safe prod-backup prod-prune prod-shell prod-status prod-health
.PHONY: vps-pull vps-up vps-down vps-restart vps-logs vps-ps vps-prepare-storage vps-generate vps-migrate vps-migrate-reset vps-seed vps-deploy vps-deploy-safe vps-backup vps-prune vps-shell vps-status vps-health vps-test-api-dev vps-test-api-prod ssh-vps-test-api-dev ssh-vps-test-api-prod
.PHONY: down api-logs

DEPLOY_ENV_FILE ?= .env.production
DEPLOY_COMPOSE_FILE ?= docker-compose.deploy.yml
SERVICE ?=
VPS_HOST ?=
VPS_PORT ?= 22
VPS_DIR ?= ~/ecommerce-production

docker-login:
	@test -n "$(DOCKER_USERNAME)" || (echo "DOCKER_USERNAME is required" && exit 1)
	@test -n "$(DOCKERHUB_TOKEN)" || (echo "DOCKERHUB_TOKEN is required" && exit 1)
	echo "$(DOCKERHUB_TOKEN)" | docker login -u "$(DOCKER_USERNAME)" --password-stdin

docker-pull-images:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) pull

deploy-up:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) up -d

deploy-down:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) down

deploy-restart:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) down
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) up -d

deploy-logs:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) logs -f

deploy-ps:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) ps

deploy-generate:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) run --rm backend sh -lc 'DATABASE_URL="postgresql://$$DB_USER:$$DB_PASSWORD@db:5432/$$DB_NAME?schema=$${DB_SCHEMA:-public}" ./apps/api/node_modules/.bin/prisma --config apps/api/prisma.config.ts generate --schema=apps/api/prisma/schema.prisma'

deploy-migrate:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) run --rm backend sh -lc 'DATABASE_URL="postgresql://$$DB_USER:$$DB_PASSWORD@db:5432/$$DB_NAME?schema=$${DB_SCHEMA:-public}" ./apps/api/node_modules/.bin/prisma --config apps/api/prisma.config.ts migrate deploy --schema=apps/api/prisma/schema.prisma'

deploy-seed:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) run --rm backend sh -lc 'DATABASE_URL="postgresql://$$DB_USER:$$DB_PASSWORD@db:5432/$$DB_NAME?schema=$${DB_SCHEMA:-public}" TS_NODE_COMPILER_OPTIONS="{\"module\":\"CommonJS\",\"moduleResolution\":\"node\"}" node -r ./apps/api/node_modules/ts-node/register/transpile-only apps/api/prisma/seed.production.ts'

deploy-prune:
	docker image prune -f

deploy-pull:
	$(MAKE) docker-pull-images
	$(MAKE) deploy-migrate
	$(MAKE) deploy-up

deploy-safe:
	DEPLOY_ENV_FILE=$(DEPLOY_ENV_FILE) DEPLOY_COMPOSE_FILE=$(DEPLOY_COMPOSE_FILE) sh ./scripts/vps-deploy-safe.sh

deploy-backup:
	ENV_FILE=$(DEPLOY_ENV_FILE) COMPOSE_FILE=$(DEPLOY_COMPOSE_FILE) BACKUP_LABEL=$${BACKUP_LABEL:-manual} bash ./scripts/backup-production.sh

# Short aliases for production Docker Hub deployment flow
prod-login: docker-login

prod-pull:
	$(MAKE) docker-pull-images

prod-up: deploy-up

prod-down: deploy-down

prod-restart: deploy-restart

prod-logs:
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) logs -f $(SERVICE)

prod-ps: deploy-ps

prod-generate: deploy-generate

prod-migrate: deploy-migrate

prod-seed: deploy-seed

prod-deploy: deploy-pull

prod-deploy-safe: deploy-safe

prod-backup: deploy-backup

prod-prune: deploy-prune

prod-shell:
	@test -n "$(SERVICE)" || (echo "SERVICE is required, e.g. make prod-shell SERVICE=backend" && exit 1)
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) exec $(SERVICE) sh

prod-status:
	@echo "Production services:"
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) ps
	@echo ""
	@echo "Resolved images:"
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) config | rg "image:"

prod-health:
	@echo "Backend logs:"
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) logs --tail=50 backend
	@echo ""
	@echo "Storefront logs:"
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) logs --tail=50 storefront
	@echo ""
	@echo "Admin logs:"
	DEPLOY_RUNTIME_ENV_FILE=$(DEPLOY_ENV_FILE) docker compose --env-file $(DEPLOY_ENV_FILE) -f $(DEPLOY_COMPOSE_FILE) logs --tail=50 admin

# VPS aliases use the runtime .env written on the server instead of .env.production.
vps-pull:
	$(MAKE) prod-pull DEPLOY_ENV_FILE=.env

vps-up:
	$(MAKE) prod-up DEPLOY_ENV_FILE=.env

vps-down:
	$(MAKE) prod-down DEPLOY_ENV_FILE=.env

vps-restart:
	$(MAKE) prod-restart DEPLOY_ENV_FILE=.env

vps-logs:
	$(MAKE) prod-logs DEPLOY_ENV_FILE=.env SERVICE="$(SERVICE)"

vps-ps:
	$(MAKE) prod-ps DEPLOY_ENV_FILE=.env

vps-prepare-storage:
	mkdir -p storage/public storage/private storage/temp prisma-data
	chown -R 1001:1001 storage prisma-data
	chmod -R 775 storage prisma-data

vps-generate:
	$(MAKE) prod-generate DEPLOY_ENV_FILE=.env

vps-migrate:
	$(MAKE) prod-migrate DEPLOY_ENV_FILE=.env

vps-migrate-reset:
	DEPLOY_RUNTIME_ENV_FILE=.env docker compose --env-file .env -f $(DEPLOY_COMPOSE_FILE) run --rm backend sh -lc 'DATABASE_URL="postgresql://$$DB_USER:$$DB_PASSWORD@db:5432/$$DB_NAME?schema=$${DB_SCHEMA:-public}" ./apps/api/node_modules/.bin/prisma --config apps/api/prisma.config.ts migrate reset --force --schema=apps/api/prisma/schema.prisma'

vps-seed:
	$(MAKE) prod-seed DEPLOY_ENV_FILE=.env

vps-deploy:
	$(MAKE) prod-deploy-safe DEPLOY_ENV_FILE=.env

vps-deploy-safe:
	$(MAKE) prod-deploy-safe DEPLOY_ENV_FILE=.env

vps-backup:
	$(MAKE) prod-backup DEPLOY_ENV_FILE=.env

vps-prune:
	$(MAKE) prod-prune DEPLOY_ENV_FILE=.env

vps-shell:
	$(MAKE) prod-shell DEPLOY_ENV_FILE=.env SERVICE="$(SERVICE)"

vps-status:
	$(MAKE) prod-status DEPLOY_ENV_FILE=.env

vps-health:
	$(MAKE) prod-health DEPLOY_ENV_FILE=.env

vps-test-api-dev:
	pnpm run test:api:dev

vps-test-api-prod:
	pnpm run test:api:prod

ssh-vps-test-api-dev:
	@test -n "$(VPS_HOST)" || (echo "VPS_HOST is required, e.g. make ssh-vps-test-api-dev VPS_HOST=user@1.2.3.4 VPS_DIR=~/ecommerce-production" && exit 1)
	ssh -p $(VPS_PORT) $(VPS_HOST) 'cd $(VPS_DIR) && pnpm run test:api:dev'

ssh-vps-test-api-prod:
	@test -n "$(VPS_HOST)" || (echo "VPS_HOST is required, e.g. make ssh-vps-test-api-prod VPS_HOST=user@1.2.3.4 VPS_DIR=~/ecommerce-production" && exit 1)
	ssh -p $(VPS_PORT) $(VPS_HOST) 'cd $(VPS_DIR) && pnpm run test:api:prod'

down: prod-down

api-logs:
	$(MAKE) prod-logs SERVICE=backend

script-fix-permissions:
	chmod +x ./scripts/fix-docker-permissions.sh
	./scripts/fix-docker-permissions.sh

# Combined commands
.PHONY: setup-dev setup-test setup-prod clear-dev health-prod fix-permissions recreate-dev recreate-prod recreate-db-dev recreate-db-prod

setup-dev:
	$(MAKE) script-setup-dev

setup-test:
	$(MAKE) script-setup-test

setup-prod:
	$(MAKE) script-setup-prod

clear-dev:
	$(MAKE) script-clear-dev

health-prod:
	$(MAKE) script-health-prod

fix-permissions:
	$(MAKE) script-fix-permissions

# Recreate commands
recreate-dev:
	@echo "🔄 Recreating development environment..."
	$(MAKE) clear-dev
	$(MAKE) setup-dev
	@echo "✅ Development environment recreated!"

recreate-prod:
	@echo "🔄 Recreating production environment..."
	@echo "⚠️  WARNING: This will destroy all production data!"
	@read -p "Are you sure? Type 'yes' to continue: " confirm && [ "$$confirm" = "yes" ]
	$(MAKE) docker-prod-down
	docker-compose --env-file .env.production down -v
	docker image rm pos-system:latest 2>/dev/null || true
	$(MAKE) docker-build-no-cache
	$(MAKE) docker-prod-up
	@echo "⏳ Waiting for services to be ready..."
	sleep 10
	$(MAKE) deploy-prod-migrate
	@echo "✅ Production environment recreated!"

recreate-db-dev:
	@echo "🗄️ Recreating development database..."
	$(MAKE) docker-dev-down
	docker-compose -f docker-compose.dev.yml --env-file .env.development down -v
	$(MAKE) docker-dev-up
	sleep 5
	$(MAKE) db-push-dev
	$(MAKE) db-seed-dev
	@echo "✅ Development database recreated!"

recreate-db-prod:
	@echo "🗄️ Recreating production database..."
	@echo "⚠️  WARNING: This will destroy all production data!"
	@read -p "Are you sure? Type 'yes' to continue: " confirm && [ "$$confirm" = "yes" ]
	$(MAKE) docker-prod-down
	docker-compose --env-file .env.production down -v
	docker image rm pos-system:latest 2>/dev/null || true
	$(MAKE) docker-build-no-cache
	$(MAKE) docker-prod-up
	sleep 10
	$(MAKE) deploy-prod-migrate
	@echo "✅ Production database recreated!"

# Help
.PHONY: help

help:
	@echo "Available commands:"
	@echo "  Application:"
	@echo "    make dev         - Run app in development mode"
	@echo "    make debug       - Run app in debug mode"
	@echo "    make prod        - Run app in production mode"
	@echo "    make build       - Build app for production"
	@echo "    make test        - Run tests"
	@echo "    make test-watch  - Run tests in watch mode"
	@echo "    make test-cov    - Run tests with coverage"
	@echo "    make test-e2e    - Run e2e tests"
	@echo "    make test-users-dev  - Run users module API test in development"
	@echo "    make test-users-test - Run users module API test in test environment"
	@echo "    make test-users-prod - Run users module API test in production"
	@echo "    make format      - Format code"
	@echo "    make lint        - Lint code"
	@echo "    make dev-full    - Run app + Tailwind in development mode"
	@echo "  Tailwind:"
	@echo "    make tw-dev      - Run Tailwind CSS in watch mode"
	@echo "    make tw-build    - Build Tailwind CSS for production (minified)"
	@echo "    make tw-build-dev - Build Tailwind CSS for development"
	@echo "    make tw-clean    - Remove Tailwind CSS output file"
	@echo "    make tw-purge    - Build Tailwind with content purging"
	@echo "    make build-full  - Build Tailwind + NestJS for production"
	@echo "    make build-full-dev - Build Tailwind + NestJS for development"
	@echo "  Redis:"
	@echo "    make redis-up           - Start Redis container"
	@echo "    make redis-down         - Stop Redis container"
	@echo "    make redis-cli          - Connect to Redis CLI"
	@echo "    make redis-flush        - Flush all Redis keys (with confirmation)"
	@echo "    make redis-logs         - View Redis container logs"
	@echo "  Docker:"
	@echo "    make docker-dev-up      - Start dev database container"
	@echo "    make docker-dev-down    - Stop dev database container"
	@echo "    make docker-prod-up     - Start production containers"
	@echo "    make docker-prod-down   - Stop production containers"
	@echo "    make docker-build       - Build Docker image for production"
	@echo "    make docker-build-no-cache - Build Docker image without cache"
	@echo "    make docker-logs        - View all production container logs"
	@echo "    make docker-logs-app    - View app container logs"
	@echo "    make docker-logs-db     - View database container logs"
	@echo "    make docker-ps          - Show running containers status"
	@echo "    make docker-clean       - Clean up Docker system and volumes"
	@echo "    make docker-clean-project - Clean up only this project's Docker resources"
	@echo "    make docker-debug       - Debug container permissions and user"
	@echo "    make docker-shell       - Open shell in app container"
	@echo "  Production Deployment:"
	@echo "    make prod-login DOCKER_USERNAME=... DOCKERHUB_TOKEN=... - Login Docker Hub on VPS"
	@echo "    make prod-pull      - Pull latest production images from Docker Hub"
	@echo "    make prod-up        - Start production stack"
	@echo "    make prod-down      - Stop production stack"
	@echo "    make down           - Alias for prod-down"
	@echo "    make prod-restart   - Restart production stack"
	@echo "    make prod-logs SERVICE=backend - Tail logs, optional SERVICE=backend|storefront|admin|db|redis"
	@echo "    make api-logs      - Tail backend/API logs"
	@echo "    make prod-ps        - Show production container status"
	@echo "    make prod-status    - Show production container status and resolved image names"
	@echo "    make prod-health    - Show recent logs for backend, storefront, and admin"
	@echo "    make prod-migrate   - Run Prisma migrations in production"
	@echo "    make prod-seed      - Run create-only production seed using the API container"
	@echo "    make prod-deploy    - Pull + up + migrate"
	@echo "    make prod-shell SERVICE=backend - Open shell inside a production container"
	@echo "    make prod-prune     - Remove dangling Docker images"
	@echo "    make deploy-prod        - Deploy to production (build + up + migrate)"
	@echo "    make deploy-prod-build  - Build and deploy with no cache"
	@echo "    make deploy-prod-restart - Restart production services"
	@echo "    make deploy-prod-migrate - Run database migrations in production"
	@echo "    make deploy-prod-seed   - Run create-only production seed"
	@echo "  Database:"
	@echo "    make db-migrate       - Run database migrations"
	@echo "    make db-studio        - Open Prisma Studio"
	@echo "    make db-push-dev      - Push schema to dev database"
	@echo "    make db-push-test     - Push schema to test database"
	@echo "    make db-push-prod     - Push schema to production database"
	@echo "    make db-reset-dev     - Reset and recreate dev database with fresh schema and seed data"
	@echo "    make db-reset-force - Reset dev database with user confirmation prompt"
	@echo "    make db-seed-dev      - Seed dev database with sample data"
	@echo "    make db-seed-test     - Seed test database with sample data"
	@echo "    make db-seed-prod     - Run create-only production seed"
	@echo "  Script commands:"
	@echo "    make script-setup-dev      - Run development setup script"
	@echo "    make script-setup-test     - Run test setup script"
	@echo "    make script-setup-prod     - Run production setup script"
	@echo "    make script-clear-dev      - Run development clear script"
	@echo "    make script-health-prod    - Run production health check script"
	@echo "    make script-fix-permissions - Fix Docker container permissions"
	@echo "  Combined:"
	@echo "    make setup-dev         - Setup development environment"
	@echo "    make setup-test        - Setup test environment"
	@echo "    make setup-prod        - Setup production environment"
	@echo "    make clear-dev         - Clear development environment"
	@echo "    make health-prod       - Check production services health"
	@echo "    make fix-permissions   - Fix Docker permissions issues"
	@echo "  Recreate Commands:"
	@echo "    make recreate-dev      - Recreate entire development environment"
	@echo "    make recreate-prod     - Recreate entire production environment (with confirmation)"
	@echo "    make recreate-db-dev   - Recreate development database only"
	@echo "    make recreate-db-prod  - Recreate production database only (with confirmation)"
