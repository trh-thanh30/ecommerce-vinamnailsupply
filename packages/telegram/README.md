# @repo/telegram

Reusable Telegram notification package for this repo's CI/CD workflows.

The GitHub workflows call `.github/actions/send-telegram-notification`, and that action delegates rendering and delivery to this package through:

```bash
pnpm notify:telegram
```

## Modes

- `text` sends an HTML Telegram message.
- `image` renders a styled PNG card and sends it as a photo.
- `both` sends the HTML message and the PNG card.

Set the repository variable `CI_TELEGRAM_MODE` to switch modes in GitHub Actions. If the variable is empty, workflows use `text`.

## Local Preview

```bash
pnpm notify:telegram \
  --dry-run \
  --mode image \
  --event ci \
  --status success \
  --project ecommerce-base \
  --environment ci \
  --branch main \
  --repository owner/ecommerce-base \
  --commit abc123def \
  --message "Preview notification" \
  --author thanh
```

Image preview mode writes `telegram-notification.preview.html` and `telegram-notification.preview.png` in the current working directory.

## Tests

```bash
pnpm --filter @repo/telegram test
```
