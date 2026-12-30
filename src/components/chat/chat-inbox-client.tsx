"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Lock, MessageSquare, Send, Sparkles } from "lucide-react";
import { useAppContext } from "@/components/providers/auth-context";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR, formatTimestamp } from "@/lib/utils";
import { toast } from "sonner";

interface ThreadSummary {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocality: string;
  propertyRent: number;
  propertyImage?: string;
  renterId: string;
  renterName: string;
  ownerId: string;
  ownerName: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface MessageRow {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "renter" | "owner";
  body: string;
  createdAt: string;
}

export function ChatInboxClient({ portalRole }: { portalRole: "renter" | "owner" }) {
  const sp = useSearchParams();
  const { user, loadingUser } = useAppContext();

  const [locked, setLocked] = useState(false);
  const [inquiryCount, setInquiryCount] = useState(0);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(sp.get("thread"));
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(Boolean(sp.get("thread")));
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [messagesLoadedFor, setMessagesLoadedFor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = useCallback(async () => {
    const res = await fetch("/api/chat/threads", { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    setLocked(Boolean(d.locked));
    setInquiryCount(Number(d.inquiryCount ?? 0));
    const list: ThreadSummary[] = d.threads ?? [];
    setThreads(list);
    setActiveId((prev) => prev || list[0]?.id || null);
  }, []);

  const loadMessages = useCallback(async (threadId: string) => {
    const res = await fetch(`/api/chat/threads/${threadId}`, { cache: "no-store" });
    if (res.status === 403) {
      setLocked(true);
      setMessages([]);
      return;
    }
    if (!res.ok) return;
    const d = await res.json();
    setMessages(d.messages ?? []);
    setMessagesLoadedFor(threadId);
  }, []);

  useEffect(() => {
    if (loadingUser) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadThreads().finally(() => setLoading(false));
  }, [user, loadingUser, loadThreads]);

  // Poll active thread every 3.5s for near-real-time updates
  useEffect(() => {
    if (!activeId || locked || !user) return;
    void loadMessages(activeId);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadMessages(activeId);
        void loadThreads();
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [activeId, locked, user, loadMessages, loadThreads]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chat/threads/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const d = await res.json();
      if (!res.ok) {
        if (d.code === "SUBSCRIPTION_REQUIRED") {
          setLocked(true);
          toast.error("Active subscription required to send messages.");
        } else {
          toast.error(d.error || "Could not send message.");
        }
        return;
      }
      setDraft("");
      setMessages((prev) => [...prev, d.message]);
      void loadThreads();
    } finally {
      setSending(false);
    }
  }

  if (!loadingUser && !user) {
    return (
      <Card className="p-8 text-center space-y-3">
        <Lock className="h-8 w-8 text-[#102c26] mx-auto" />
        <h1 className="font-display text-xl font-bold text-[#102c26]">Sign in to access Messages</h1>
        <p className="text-sm text-[#5c665f]">Direct Renter ↔ Owner chat requires an account and an active subscription.</p>
        <Button asChild size="sm"><Link href="/login">Sign in</Link></Button>
      </Card>
    );
  }

  if (loading) return <Skeleton className="h-[520px] w-full" />;

  // Hard UI Paywall — NO chat threads or message previews are shown before subscription
  if (locked) {
    return (
      <Card className="p-10 text-center max-w-xl mx-auto space-y-4 border-2 border-[#102c26]/30 bg-white">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#92400e]">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">
          Direct Chat Is Locked
        </h1>
        <p className="text-sm text-[#5c665f] leading-relaxed">
          {portalRole === "owner"
            ? inquiryCount > 0
              ? `You have ${inquiryCount} renter inquiry thread(s) waiting. Activate Owner Connect to open and reply directly.`
              : "Activate the Owner Connect subscription to open chats and reply directly to interested Bengaluru renters."
            : "No chat opens until you activate TrueStay Plus or Pro. Upgrade to message verified property owners directly, unlock unlimited saved homes, and access full comparison tools."}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button asChild size="lg">
            <Link href="/pricing">
              <Sparkles className="h-4 w-4" />
              View Subscription Plans
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/search">Browse Listings</Link>
          </Button>
        </div>
        <p className="text-[11px] text-[#5c665f]">
          Academic demo checkout available — no real payment required.
        </p>
      </Card>
    );
  }

  const activeThread = threads.find((t) => t.id === activeId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102c26]">
            {portalRole === "owner" ? "Renter Inquiries" : "Owner Messages"}
          </h1>
          <p className="text-xs text-[#5c665f]">Direct verified messaging unlocked by your active subscription.</p>
        </div>
        <Badge variant="success">Chat Unlocked • {user?.subscription?.plan.replace("_", " ").toUpperCase()}</Badge>
      </div>

      {threads.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <MessageSquare className="h-8 w-8 text-[#102c26] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#102c26]">No conversations yet</h2>
          <p className="text-sm text-[#5c665f]">
            {portalRole === "owner"
              ? "When subscribed renters message you about your listings, threads appear here."
              : "Open any approved property listing and click “Chat with Owner” to start messaging."}
          </p>
          {portalRole === "renter" && (
            <Button asChild size="sm"><Link href="/search">Explore Listings</Link></Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[310px_1fr] h-[calc(100vh-14rem)] min-h-[480px] max-h-[680px]">
          {/* Thread list — hidden on phones when viewing an active conversation */}
          <Card
            className={`overflow-y-auto divide-y divide-[#dfd8c7] ${
              mobileShowChat ? "hidden lg:block" : "block"
            }`}
          >
            {threads.map((t) => {
              const selected = t.id === activeId;
              const counterpart = portalRole === "owner" ? t.renterName : t.ownerName;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveId(t.id);
                    setMobileShowChat(true);
                  }}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer flex gap-3 min-h-[68px] ${
                    selected ? "bg-[#e6eee9]/70" : "hover:bg-[#f5f2e9]"
                  }`}
                >
                  <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-[#e5dfd0] shrink-0">
                    <Image
                      src={t.propertyImage || "/images/properties/living-modern-1.jpg"}
                      alt={t.propertyTitle}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-xs text-[#102c26] truncate">{counterpart}</span>
                      {t.unreadCount > 0 && (
                        <Badge variant="default" className="text-[10px] px-1.5 py-0">{t.unreadCount}</Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-[#102c26] truncate font-medium">{t.propertyTitle}</div>
                    <div className="text-[11px] text-[#5c665f] truncate mt-0.5">{t.lastMessageText}</div>
                  </div>
                </button>
              );
            })}
          </Card>

          {/* Active message pane — full-height on phones with Back button */}
          <Card
            className={`flex flex-col overflow-hidden ${
              mobileShowChat ? "flex" : "hidden lg:flex"
            }`}
          >
            {activeThread ? (
              <>
                <div className="p-3 sm:p-3.5 border-b border-[#dfd8c7] bg-[#f5f2e9] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      aria-label="Back to conversations"
                      className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white border border-[#d5cdba] text-[#102c26] cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#102c26] truncate">
                        {portalRole === "owner" ? activeThread.renterName : activeThread.ownerName}
                      </div>
                      <Link href={`/properties/${activeThread.propertyId}`} className="text-xs text-[#102c26] hover:underline truncate block">
                        {activeThread.propertyTitle} · {formatINR(activeThread.propertyRent)}/mo
                      </Link>
                    </div>
                  </div>
                  <Badge variant="muted" className="capitalize shrink-0">{portalRole === "owner" ? "Renter" : "Owner"}</Badge>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
                  {messagesLoadedFor !== activeThread.id ? (
                    <div className="space-y-3 py-4">
                      <Skeleton className="h-12 w-2/3" />
                      <Skeleton className="h-12 w-1/2 ml-auto" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center text-xs text-[#5c665f] py-10">
                      Send the first message below to discuss availability, visit slots, or deposit terms.
                    </div>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderId === user?.id;
                      return (
                        <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm space-y-0.5 ${
                              mine
                                ? "bg-[#102c26] text-white rounded-br-sm"
                                : "bg-[#ebe6d8] text-[#102c26] rounded-bl-sm"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                            <div className={`text-[10px] ${mine ? "text-white/75" : "text-[#5c665f]"}`}>
                              {m.senderName} • {formatTimestamp(m.createdAt)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form onSubmit={sendMessage} className="p-3 border-t border-[#dfd8c7] bg-[#f5f2e9] flex gap-2">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    maxLength={1500}
                    disabled={sending}
                  />
                  <Button type="submit" disabled={sending || !draft.trim()}>
                    <Send className="h-4 w-4" />
                    Send
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-[#5c665f]">
                Select a conversation to begin messaging.
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
