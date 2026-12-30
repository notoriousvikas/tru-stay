import { hasMongoUri } from "@/lib/env";

export interface ApiUsageEvent {
  id: string;
  route: string;
  method: string;
  statusCode: number;
  durationMs: number;
  service: "api" | "maps" | "grok" | "auth" | "db" | "benchmark";
  errorMessage?: string;
  timestamp: string;
}

const MAX_EVENTS = 300;
const memoryEvents: ApiUsageEvent[] = [];

function sanitizeMessage(msg?: string): string | undefined {
  if (!msg) return undefined;
  return msg
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/AIza[A-Za-z0-9_-]{20,}/g, "[MAPS_KEY_REDACTED]")
    .replace(/xai-[A-Za-z0-9_-]{12,}/gi, "[XAI_KEY_REDACTED]")
    .replace(/gsk_[A-Za-z0-9_-]{12,}/gi, "[GROQ_KEY_REDACTED]")
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, "mongodb://[REDACTED]@")
    .slice(0, 240);
}

export function recordApiEvent(event: Omit<ApiUsageEvent, "id" | "timestamp">): void {
  const entry: ApiUsageEvent = {
    ...event,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    errorMessage: sanitizeMessage(event.errorMessage),
    timestamp: new Date().toISOString(),
  };

  memoryEvents.unshift(entry);
  if (memoryEvents.length > MAX_EVENTS) {
    memoryEvents.length = MAX_EVENTS;
  }

  // Opportunistically persist errors/key events to MongoDB without blocking response
  if (hasMongoUri() && (event.statusCode >= 400 || event.service !== "api")) {
    import("@/models/ApiLog")
      .then(({ ApiLog }) =>
        import("@/lib/db/mongoose").then(async ({ tryConnectDB }) => {
          const ok = await tryConnectDB();
          if (!ok) return;
          await ApiLog.create({
            route: entry.route,
            method: entry.method,
            statusCode: entry.statusCode,
            durationMs: entry.durationMs,
            service: entry.service,
            errorMessage: entry.errorMessage,
          }).catch(() => {});
        })
      )
      .catch(() => {});
  }
}

export function getRecentMemoryLogs(limit = 100): ApiUsageEvent[] {
  return memoryEvents.slice(0, limit);
}

export function getMemoryUsageSummary() {
  const total = memoryEvents.length;
  const errors = memoryEvents.filter((e) => e.statusCode >= 400).length;
  const avgMs =
    total > 0 ? Math.round(memoryEvents.reduce((acc, e) => acc + e.durationMs, 0) / total) : 0;
  const byService = memoryEvents.reduce<Record<string, { count: number; errors: number }>>((acc, e) => {
    acc[e.service] = acc[e.service] || { count: 0, errors: 0 };
    acc[e.service].count += 1;
    if (e.statusCode >= 400) acc[e.service].errors += 1;
    return acc;
  }, {});
  return { total, errors, avgMs, byService };
}
