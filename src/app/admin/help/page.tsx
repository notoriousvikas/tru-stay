import { Suspense } from "react";
import { HelpDeskClient } from "@/components/help/help-desk-client";
import { Skeleton } from "@/components/ui/card";

export default function AdminHelpPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full" />}>
      <HelpDeskClient mode="admin" />
    </Suspense>
  );
}
