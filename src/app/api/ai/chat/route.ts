import { NextResponse } from "next/server";
import { aiChatRequestSchema } from "@/schemas/ai";
import { getSessionFromRequest, isSameOriginMutation } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { orchestrateTrueStayAI } from "@/lib/ai/orchestrator/orchestrator";
import { tryConnectDB } from "@/lib/db/mongoose";
import { AIConversation } from "@/models/AIConversation";
import { SavedSearch } from "@/models/SavedSearch";
import { isValidObjectId } from "@/lib/utils";
import { saveSearchSchema } from "@/schemas/search";
import { recordApiEvent } from "@/lib/telemetry";

export async function POST(request: Request) {
  const started = Date.now();
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const rl = checkRateLimit(`ai:${getClientIp(request)}`, 25, 60_000 * 5);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `AI request limit reached. Please retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid message payload", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const session = await getSessionFromRequest(request);

    // Handle explicit user-confirmed action (e.g., saving a search)
    if (parsed.data.confirmAction) {
      if (!session) {
        return NextResponse.json({ error: "Sign in to save searches." }, { status: 401 });
      }
      if (parsed.data.confirmAction.type === "save_search") {
        const sp = saveSearchSchema.safeParse(parsed.data.confirmAction.payload);
        if (!sp.success) {
          return NextResponse.json({ error: "Invalid search payload to save." }, { status: 400 });
        }
        const ok = await tryConnectDB();
        if (!ok || !isValidObjectId(session.sub)) {
          return NextResponse.json({ error: "Database unavailable for saving." }, { status: 503 });
        }
        const saved = await SavedSearch.create({
          userId: session.sub,
          ...sp.data,
        });
        return NextResponse.json({
          savedSearchId: String(saved._id),
          message: "Saved search added to your renter dashboard.",
        });
      }
    }

    const response = await orchestrateTrueStayAI({
      message: parsed.data.message,
      userId: session?.sub,
      history: parsed.data.history,
      contextPropertyIds: parsed.data.contextPropertyIds,
      anchorPlaceId: parsed.data.anchorPlaceId,
      mode: parsed.data.mode,
      commutingDaysPerMonth: parsed.data.commutingDaysPerMonth,
    });

    // Persist conversation history for signed-in users
    let conversationId = parsed.data.conversationId;
    if (session && isValidObjectId(session.sub)) {
      const ok = await tryConnectDB();
      if (ok) {
        const userMsg = { role: "user" as const, content: parsed.data.message, createdAt: new Date() };
        const assistantMsg = {
          role: "assistant" as const,
          content: `${response.headline}\n\n${response.explanation}`,
          propertyIds: response.results.map((r) => r.property._id),
          timeline: response.timeline,
          createdAt: new Date(),
        };

        if (conversationId && isValidObjectId(conversationId)) {
          await AIConversation.updateOne(
            { _id: conversationId, userId: session.sub },
            { $push: { messages: { $each: [userMsg, assistantMsg] } } }
          ).catch(() => {});
        } else {
          const conv = await AIConversation.create({
            userId: session.sub,
            title: parsed.data.message.slice(0, 80),
            messages: [userMsg, assistantMsg],
          }).catch(() => null);
          if (conv) conversationId = String(conv._id);
        }
      }
    }

    recordApiEvent({
      route: "/api/ai/chat",
      method: "POST",
      statusCode: 200,
      durationMs: Date.now() - started,
      service: "grok",
    });

    return NextResponse.json({ ...response, conversationId });
  } catch (err) {
    recordApiEvent({
      route: "/api/ai/chat",
      method: "POST",
      statusCode: 500,
      durationMs: Date.now() - started,
      service: "grok",
      errorMessage: err instanceof Error ? err.message : "AI orchestrator failure",
    });
    return NextResponse.json({ error: "Unable to process AI request right now." }, { status: 500 });
  }
}
