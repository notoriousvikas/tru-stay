import { getAiProviderConfig } from "@/lib/env";
import { recordApiEvent } from "@/lib/telemetry";
import { z } from "zod";

export interface GrokMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GrokCallOptions {
  messages: GrokMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
}

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text.trim();
}

export async function callGrokChat(
  options: GrokCallOptions
): Promise<{ ok: true; content: string; model: string; provider: "xai" | "groq" } | { ok: false; error: string }> {
  const cfg = getAiProviderConfig();
  if (!cfg) {
    return { ok: false, error: "Neither XAI_API_KEY nor GROQ_API_KEY is configured." };
  }

  const timeoutMs = options.timeoutMs ?? cfg.timeoutMs;
  const maxRetries = Math.min(2, options.maxRetries ?? cfg.maxRetries);
  const routeLabel = cfg.provider === "xai" ? "xai/chat/completions" : "groq/chat/completions";

  let useJsonFormat = Boolean(options.jsonMode);
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const started = Date.now();
    try {
      const res = await fetch(cfg.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          messages: options.messages,
          temperature: options.temperature ?? 0.2,
          max_tokens: options.maxTokens ?? 900,
          ...(useJsonFormat ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const durationMs = Date.now() - started;
      if (!res.ok) {
        const status = res.status;
        recordApiEvent({
          route: routeLabel,
          method: "POST",
          statusCode: status,
          durationMs,
          service: "grok",
          errorMessage: `${cfg.provider.toUpperCase()} API HTTP ${status}`,
        });
        // Retry once without response_format if provider rejected json_object mode with HTTP 400
        if (status === 400 && useJsonFormat && attempt < maxRetries) {
          useJsonFormat = false;
          continue;
        }
        if (attempt < maxRetries && (status === 429 || status >= 500)) {
          continue;
        }
        return { ok: false, error: `${cfg.provider.toUpperCase()} API returned HTTP ${status}` };
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      recordApiEvent({
        route: routeLabel,
        method: "POST",
        statusCode: 200,
        durationMs,
        service: "grok",
      });
      if (!content) {
        return { ok: false, error: `${cfg.provider.toUpperCase()} returned an empty response.` };
      }
      return { ok: true, content, model: cfg.model, provider: cfg.provider };
    } catch (err) {
      recordApiEvent({
        route: routeLabel,
        method: "POST",
        statusCode: 504,
        durationMs: Date.now() - started,
        service: "grok",
        errorMessage: err instanceof Error ? err.message : "AI timeout",
      });
      if (attempt < maxRetries) continue;
      return { ok: false, error: err instanceof Error ? err.message : "AI request failed" };
    }
  }

  return { ok: false, error: "AI request exhausted retries." };
}

export async function callGrokStructured<T>(
  options: GrokCallOptions,
  schema: z.ZodType<T>
): Promise<{ ok: true; data: T; model: string; provider: "xai" | "groq" } | { ok: false; error: string }> {
  const res = await callGrokChat({ ...options, jsonMode: true });
  if (!res.ok) return res;
  try {
    const parsed = JSON.parse(extractJsonBlock(res.content));
    const validated = schema.safeParse(parsed);
    if (!validated.success) {
      return {
        ok: false,
        error: `Structured AI output failed schema validation: ${validated.error.issues[0]?.message ?? "invalid JSON"}`,
      };
    }
    return { ok: true, data: validated.data, model: res.model, provider: res.provider };
  } catch {
    return { ok: false, error: "Failed to parse JSON from AI response." };
  }
}
