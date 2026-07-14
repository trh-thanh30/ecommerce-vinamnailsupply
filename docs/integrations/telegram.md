# Telegram CI/CD Notifications

This repo ships reusable Telegram notification code at `packages/telegram`.

GitHub workflows should call `.github/actions/send-telegram-notification`; that action only prepares the runtime, collects workflow job metadata, and delegates rendering/delivery to `pnpm notify:telegram`.

## Modes

- `text` sends a Telegram `sendMessage` payload with `parse_mode: HTML`.
- `image` renders a styled PNG card and sends it with `sendPhoto`.
- `both` sends the HTML message and the PNG card.

Telegram does not render arbitrary CSS inside normal text messages. For styled notifications, use `image` or `both`.

## Required GitHub Secrets

- `CI_TELEGRAM_BOT_TOKEN`
- `CI_TELEGRAM_CHAT_ID`

Optional:

- `CI_TELEGRAM_MESSAGE_THREAD_ID`

## Optional GitHub Variables

- `CI_TELEGRAM_MODE` - `text`, `image`, or `both`. Defaults to `text`.

## CLI Usage

```bash
pnpm notify:telegram \
  --event deploy \
  --status success \
  --mode both \
  --project ecommerce-base \
  --environment production \
  --repository owner/repo \
  --branch main \
  --commit abc123def \
  --message "Deploy production" \
  --author thanh \
  --run-url https://github.com/owner/repo/actions/runs/1
```

Preview without sending:

```bash
pnpm notify:telegram --dry-run --mode image --event ci --status failed --project ecommerce-base
```

Dry-run image mode writes:

- `telegram-notification.preview.html`
- `telegram-notification.preview.png`

## GitHub Actions Job Details

The helper script at `.github/scripts/collect-github-actions-jobs.mjs` reads the current workflow run from the GitHub Actions API and returns job, step, duration, and status totals for the Telegram CLI.

Workflows that use this helper need:

```yaml
permissions:
  contents: read
  actions: read
```
