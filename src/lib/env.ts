export function isDemoMode(): boolean {
  const flag = process.env.DEMO_MODE;
  if (flag === undefined || flag === "") {
    return !hasLiveMapsServerKey() || !hasLiveAiKey();
  }
  return flag.toLowerCase() === "true" || flag === "1";
}

export function hasMongoUri(): boolean {
  const uri = process.env.MONGODB_URI;
  return Boolean(uri && uri.trim().length > 0 && !uri.includes("<username>"));
}

export function hasLiveGrokKey(): boolean {
  const key = process.env.XAI_API_KEY;
  return Boolean(key && key.trim().length > 10);
}

export function hasLiveGroqKey(): boolean {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key.trim().length > 10);
}

export function hasLiveAiKey(): boolean {
  return hasLiveGrokKey() || hasLiveGroqKey();
}

export function getAiProviderConfig(): {
  provider: "xai" | "groq";
  apiKey: string;
  endpoint: string;
  model: string;
  timeoutMs: number;
  maxRetries: number;
} | null {
  if (hasLiveGrokKey()) {
    return {
      provider: "xai",
      apiKey: process.env.XAI_API_KEY!.trim(),
      endpoint: "https://api.x.ai/v1/chat/completions",
      model: process.env.XAI_MODEL?.trim() || "grok-3-mini",
      timeoutMs: 9000,
      maxRetries: 1,
    };
  }
  if (hasLiveGroqKey()) {
    const parsedTimeout = Number(process.env.GROQ_TIMEOUT_MS);
    const parsedRetries = Number(process.env.GROQ_MAX_RETRIES);
    return {
      provider: "groq",
      apiKey: process.env.GROQ_API_KEY!.trim(),
      endpoint: "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
      timeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout >= 2000 ? Math.min(30000, parsedTimeout) : 15000,
      maxRetries: Number.isFinite(parsedRetries) && parsedRetries >= 0 ? Math.min(2, parsedRetries) : 1,
    };
  }
  return null;
}

export function hasLiveMapsServerKey(): boolean {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  return Boolean(key && key.trim().length > 10);
}

export function hasLiveMapsBrowserKey(): boolean {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;
  return Boolean(key && key.trim().length > 10);
}

export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length >= 16) {
    return new TextEncoder().encode(secret.trim());
  }
  if (process.env.NODE_ENV === "production" && process.env.VERCEL === "1") {
    throw new Error("JWT_SECRET environment variable must be configured with at least 16 characters.");
  }
  return new TextEncoder().encode("truestay-local-dev-only-secret-change-in-production-2026");
}

export function getXaiModel(): string {
  const cfg = getAiProviderConfig();
  return cfg?.model || process.env.XAI_MODEL?.trim() || "grok-3-mini";
}

export function getEnvStatus() {
  const ai = getAiProviderConfig();
  return {
    mongoConfigured: hasMongoUri(),
    grokConfigured: hasLiveAiKey(),
    aiProvider: ai?.provider ?? "none",
    mapsServerConfigured: hasLiveMapsServerKey(),
    mapsBrowserConfigured: hasLiveMapsBrowserKey(),
    demoMode: isDemoMode(),
    xaiModel: ai?.model || "none",
  };
}
