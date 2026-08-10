# Shared VPS Observability Stack

Production deploy includes:

- Loki for log storage
- Grafana Alloy for Docker log collection
- Grafana for log exploration and dashboards

Alloy reads the VPS Docker socket, so it intentionally collects logs from every
Compose project on the host (for example ecommerce, warranty, and Traefik). The
provisioned `VPS Docker Logs` dashboard separates them with the `Compose project`
filter, which is backed by Docker's `compose_project` label.

## Deploy

Use the same deploy compose file as the application:

```bash
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml up -d loki alloy grafana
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
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml ps loki alloy grafana
DEPLOY_RUNTIME_ENV_FILE=.env.production docker compose --env-file .env.production -f docker-compose.deploy.yml logs -f alloy
```

In Grafana, open `VPS Docker Logs` and choose one or more values from
`Compose project`. `All` intentionally combines logs from every project.

In Explore, use the `Loki` datasource and include `compose_project` when you
want a single application:

```logql
{compose_project="ecommerce-production", container="ecommerce-api"}
```

```logql
{compose_project="lexzenz-warranty-management", level="error"}
```

```logql
{compose_project=~"ecommerce-production|lexzenz-warranty-management", context="HTTP"} | json | statusCode >= 500
```

## Log time range

Grafana and Lazydocker keep showing historical entries until their selected time
range or view is changed. A setting such as `since: 15m` only limits the visible
window to the last 15 minutes; it does not delete older Docker or Loki logs.

## Promtail migration

Promtail has reached end of life, so this stack uses Alloy. The first Alloy start
uses a new `alloy_data` volume for Docker read positions. Loki and Grafana keep
their existing `loki_data` and `grafana_data` volumes, so stored logs, users, and
dashboards are not removed. The old Promtail positions volume may be deleted
manually only after the Alloy deployment has been verified.

## Environment Values With `$`

Docker Compose interpolates `$` in env values. If a secret contains `$`, escape it as `$$` in the deploy env file used by Compose.
