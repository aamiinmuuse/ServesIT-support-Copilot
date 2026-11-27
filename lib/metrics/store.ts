/**
 * In-memory request metrics. Counts are per server instance and reset on
 * restart; replace with a shared store for multi-instance deployments.
 */
interface MetricsState {
  totalRequests: number;
  activeRequests: number;
  completedRequests: number;
  totalLatencyMs: number;
  totalCost: number;
}

export interface MetricsSnapshot {
  totalRequests: number;
  totalCost: number;
  averageLatency: number;
  activeRequests: number;
}

// Kept on globalThis so route bundles and hot reloads share one state.
const globalStore = globalThis as typeof globalThis & {
  servesitMetrics?: MetricsState;
};

const state: MetricsState = (globalStore.servesitMetrics ??= {
  totalRequests: 0,
  activeRequests: 0,
  completedRequests: 0,
  totalLatencyMs: 0,
  totalCost: 0,
});

export function recordRequestStart(): void {
  state.totalRequests += 1;
  state.activeRequests += 1;
}

export function recordRequestEnd(latencyMs: number): void {
  state.activeRequests -= 1;
  state.completedRequests += 1;
  state.totalLatencyMs += latencyMs;
}

export function getMetrics(): MetricsSnapshot {
  const average =
    state.completedRequests === 0
      ? 0
      : state.totalLatencyMs / state.completedRequests;

  return {
    totalRequests: state.totalRequests,
    totalCost: state.totalCost, // Stays 0 until AI calls are added.
    averageLatency: Math.round(average * 100) / 100, // milliseconds
    activeRequests: state.activeRequests,
  };
}
