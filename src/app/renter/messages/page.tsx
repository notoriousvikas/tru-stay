import { Suspense } from "react";
import { ChatInboxClient } from "@/components/chat/chat-inbox-client";
import { Skeleton } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default function RenterMessagesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[520px] w-full" />}>
      <ChatInboxClient portalRole="renter" />
    </Suspense>
  );
}
