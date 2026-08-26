const DEFAULT_INTERVAL_MS = 60_000;
let memoryMetricsStarted = false;

function toMegabytes(bytes: number) {
  return Math.round((bytes / 1024 / 1024) * 100) / 100;
}

function readIntervalMs() {
  const configured = Number.parseInt(process.env.MEMORY_METRICS_INTERVAL_MS ?? '', 10);

  return Number.isFinite(configured) && configured >= 5_000 ? configured : DEFAULT_INTERVAL_MS;
}

function emitMemoryMetrics() {
  const memory = process.memoryUsage();

  console.info(
    JSON.stringify({
      event: 'node_memory_metrics',
      rssMb: toMegabytes(memory.rss),
      heapUsedMb: toMegabytes(memory.heapUsed),
      heapTotalMb: toMegabytes(memory.heapTotal),
      externalMb: toMegabytes(memory.external),
      arrayBuffersMb: toMegabytes(memory.arrayBuffers),
    }),
  );
}

/**
 * Starts low-volume Node memory telemetry for production diagnosis.
 * Deployment configuration controls whether periodic application logs are enabled.
 */
export function startMemoryMetrics() {
  if (process.env.ENABLE_MEMORY_METRICS !== 'true') {
    return;
  }

  if (memoryMetricsStarted) {
    return;
  }

  memoryMetricsStarted = true;

  emitMemoryMetrics();

  const timer = setInterval(emitMemoryMetrics, readIntervalMs());
  timer.unref();
}
