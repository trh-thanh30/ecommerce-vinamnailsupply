export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startMemoryMetrics } = await import('./memory-metrics.server');
    startMemoryMetrics();
  }
}
