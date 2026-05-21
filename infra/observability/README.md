# Observability Stack

Production deploy includes:

- Loki for log storage
- Promtail for Docker log collection
- Grafana for log exploration and dashboards

## Deploy

Use the same deploy compose file as the application:

```bash
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml up -d loki promtail grafana
```

Grafana is bound to localhost by default:

```txt
127.0.0.1:${GRAFANA_PORT:-3003}
```

Open it through an SSH tunnel or put it behind a protected reverse proxy. Do not expose Loki publicly.

## Required Environment

Set these in the runtime env file:

```env
GRAFANA_PORT=3003
GRAFANA_ADMIN_USER=admin
GRAFANA_ADMIN_PASSWORD=change-me
GRAFANA_LOG_LEVEL=info
```

Change `GRAFANA_ADMIN_PASSWORD` before production use.

## Verify

```bash
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml ps loki promtail grafana
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml logs -f promtail
```

In Grafana, use Explore with the `Loki` datasource:

```logql
{container="ecommerce-api"}
```

```logql
{level="error"}
```

```logql
{context="HTTP"} | json | statusCode >= 500
```

## Environment Values With `$`

Docker Compose interpolates `$` in env values. If a secret contains `$`, escape it as `$$` in the deploy env file used by Compose.
