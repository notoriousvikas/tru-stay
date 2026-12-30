import { Skeleton } from "@/components/ui/card";

export default function SearchLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-[1.28fr_0.92fr]">
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-[24px]" />
          ))}
        </div>
        <Skeleton className="h-[520px] w-full rounded-[26px]" />
      </div>
    </div>
  );
}
