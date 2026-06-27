import { PAYMENT_LINK_REGENERATE_COOLDOWN_MS, type Payment } from '@repo/shared';
import { useEffect, useMemo, useState } from 'react';

function toTime(value?: Date | string | null) {
  if (!value) return null;

  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

export function usePaymentLinkCooldown(payment?: Payment | null) {
  const [now, setNow] = useState(() => Date.now());

  const generatedAtMs = toTime(payment?.payment_link_generated_at);
  const nextGenerateAtMs = useMemo(() => {
    const explicitNextGenerateAtMs = toTime(payment?.payment_link_next_generate_at);
    if (explicitNextGenerateAtMs) return explicitNextGenerateAtMs;

    return generatedAtMs ? generatedAtMs + PAYMENT_LINK_REGENERATE_COOLDOWN_MS : null;
  }, [generatedAtMs, payment?.payment_link_next_generate_at]);

  const serverNowMs = toTime(payment?.payment_link_server_now);
  const serverReceivedAtMs = toTime(payment?.payment_link_server_received_at);
  const serverOffsetMs =
    serverNowMs !== null && serverReceivedAtMs !== null ? serverNowMs - serverReceivedAtMs : 0;
  const adjustedNow = now + serverOffsetMs;
  const remainingMs = nextGenerateAtMs ? Math.max(0, nextGenerateAtMs - adjustedNow) : 0;

  useEffect(() => {
    if (!nextGenerateAtMs) return;

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [nextGenerateAtMs]);

  return {
    remainingMs,
    isCoolingDown: remainingMs > 0,
  };
}
