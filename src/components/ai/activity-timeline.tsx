import { CheckCircle2, AlertCircle, MinusCircle } from "lucide-react";
import type { TimelineStep } from "@/lib/ai/orchestrator/orchestrator";

export function ActivityTimeline({ steps }: { steps: TimelineStep[] }) {
  if (!steps || steps.length === 0) return null;
  return (
    <ol className="space-y-2 rounded-xl border border-[#dfd8c7] bg-[#f5f2e9] p-3.5 text-xs">
      {steps.map((s, idx) => (
        <li key={idx} className="flex items-start gap-2.5">
          {s.status === "done" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#102c26] mt-0.5" />
          ) : s.status === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#b91c1c] mt-0.5" />
          ) : (
            <MinusCircle className="h-4 w-4 shrink-0 text-[#5c665f] mt-0.5" />
          )}
          <div className="min-w-0">
            <span className="font-semibold text-[#102c26]">{s.step}</span>
            {s.detail && <p className="text-[#5c665f] mt-0.5 leading-snug">{s.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
