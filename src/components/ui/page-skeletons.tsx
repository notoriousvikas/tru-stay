import { Skeleton } from "@/components/ui/card";

export function DashboardListSkeleton({ kpis = 4, rows = 4 }: { kpis?: number; rows?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading content">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-9 w-64 sm:w-80 rounded-xl" />
          <Skeleton className="h-4 w-72 sm:w-96 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </div>

      {kpis > 0 && (
        <div
          className={`grid grid-cols-2 gap-3 sm:gap-4 ${
            kpis === 3 ? "lg:grid-cols-3" : kpis === 2 ? "lg:grid-cols-2" : "lg:grid-cols-4"
          }`}
        >
          {Array.from({ length: kpis }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#e3dccb] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-24 rounded-md" />
                <Skeleton className="h-4 w-4 rounded-md" />
              </div>
              <Skeleton className="h-7 w-28 rounded-lg" />
              <Skeleton className="h-3 w-20 rounded-md" />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-3xl border border-[#e3dccb] bg-white p-2.5 flex flex-col sm:flex-row gap-2.5">
        <Skeleton className="h-10 flex-1 rounded-full" />
        <div className="flex gap-1.5">
          <Skeleton className="h-10 w-16 rounded-full" />
          <Skeleton className="h-10 w-20 rounded-full" />
          <Skeleton className="h-10 w-20 rounded-full" />
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#e3dccb] bg-white p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <Skeleton className="h-14 w-14 rounded-2xl shrink-0" />
              <div className="space-y-2 flex-1 min-w-0">
                <Skeleton className="h-4 w-2/5 rounded-md" />
                <Skeleton className="h-3 w-3/5 rounded-md" />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Skeleton className="h-7 w-20 rounded-full" />
              <Skeleton className="h-8 w-20 rounded-full hidden sm:block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardInboxSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading conversations">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-9 w-64 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[340px_1fr] min-h-[480px]">
        <div className="rounded-2xl border border-[#e3dccb] bg-white p-3 space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-[#fbf9f4] p-3.5 space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-20 rounded-md" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
              <Skeleton className="h-4 w-4/5 rounded-md" />
              <Skeleton className="h-3 w-3/5 rounded-md" />
            </div>
          ))}
        </div>
        <div className="hidden lg:flex flex-col rounded-2xl border border-[#e3dccb] bg-white overflow-hidden">
          <div className="p-4 border-b border-[#ebe6d8] space-y-2 bg-[#fbf9f4]">
            <Skeleton className="h-5 w-52 rounded-md" />
            <Skeleton className="h-3.5 w-36 rounded-md" />
          </div>
          <div className="flex-1 p-5 space-y-4">
            <Skeleton className="h-14 w-3/5 rounded-2xl" />
            <Skeleton className="h-16 w-1/2 ml-auto rounded-2xl" />
            <Skeleton className="h-12 w-2/5 rounded-2xl" />
          </div>
          <div className="p-3 border-t border-[#ebe6d8] flex gap-2">
            <Skeleton className="h-10 flex-1 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardAiSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading tru-stay AI">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-40 rounded-full" />
          <Skeleton className="h-10 w-36 rounded-full" />
        </div>
      </div>
      <div className="rounded-3xl border border-[#e3dccb] bg-white p-6 space-y-4">
        <Skeleton className="h-5 w-64 rounded-md" />
        <div className="grid sm:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-14 w-full rounded-full" />
    </div>
  );
}

export function DashboardGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading homes">
      <div className="space-y-2">
        <Skeleton className="h-9 w-56 rounded-xl" />
        <Skeleton className="h-4 w-72 max-w-full rounded-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-[24px] border border-[#e3dccb] bg-white overflow-hidden">
            <Skeleton className="h-48 w-full rounded-none" />
            <div className="p-4 space-y-2.5">
              <Skeleton className="h-3 w-24 rounded-md" />
              <Skeleton className="h-5 w-4/5 rounded-md" />
              <div className="pt-2 flex justify-between items-end">
                <Skeleton className="h-7 w-24 rounded-lg" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardFormSkeleton() {
  return (
    <div className="space-y-6 max-w-3xl" aria-busy="true" aria-label="Loading form">
      <div className="space-y-2">
        <Skeleton className="h-9 w-60 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
      </div>
      <div className="rounded-3xl border border-[#e3dccb] bg-white p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="flex justify-end gap-2">
          <Skeleton className="h-10 w-28 rounded-full" />
          <Skeleton className="h-10 w-40 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function PricingSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-10" aria-busy="true" aria-label="Loading pricing">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <Skeleton className="h-6 w-36 rounded-full mx-auto" />
        <Skeleton className="h-11 w-96 max-w-full rounded-xl mx-auto" />
        <Skeleton className="h-4 w-72 max-w-full rounded-lg mx-auto" />
        <Skeleton className="h-11 w-56 rounded-full mx-auto mt-4" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-[28px] border border-[#e3dccb] bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-9 w-32 rounded-lg" />
            <div className="space-y-2.5 pt-2">
              {Array.from({ length: 4 }).map((__, j) => (
                <Skeleton key={j} className="h-3.5 w-full rounded-md" />
              ))}
            </div>
            <Skeleton className="h-11 w-full rounded-full mt-4" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EditorialPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-64 w-full rounded-[32px]" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-[24px] border border-[#e3dccb] bg-white p-6 space-y-3">
            <Skeleton className="h-11 w-11 rounded-2xl" />
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-3.5 w-full rounded-md" />
            <Skeleton className="h-3.5 w-4/5 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuthPageSkeleton() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f5f2e9]" aria-busy="true" aria-label="Loading sign in">
      <Skeleton className="hidden lg:block m-3 rounded-[32px]" />
      <div className="flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <Skeleton className="h-9 w-48 rounded-xl" />
          <Skeleton className="h-4 w-64 rounded-lg" />
          <div className="rounded-3xl border border-[#e3dccb] bg-white p-7 space-y-4">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
          <Skeleton className="h-28 w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function HeroPageSkeleton() {
  return (
    <div className="bg-[#f5f2e9] px-2 pt-2 pb-12 sm:px-4 sm:pt-3 space-y-12" aria-busy="true" aria-label="Loading tru-stay">
      <div className="relative mx-auto min-h-[85vh] max-w-[1480px] rounded-[28px] sm:rounded-[36px] bg-[#102c26] overflow-hidden p-6 sm:p-10 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="hidden lg:flex gap-2">
            <div className="h-9 w-24 rounded-full bg-white/10" />
            <div className="h-9 w-24 rounded-full bg-white/10" />
            <div className="h-9 w-20 rounded-full bg-white/10" />
          </div>
          <div className="h-10 w-32 rounded-full bg-[#f5f2e9]/90 mx-auto lg:mx-0" />
          <div className="hidden lg:flex gap-2">
            <div className="h-9 w-20 rounded-full bg-white/10" />
            <div className="h-9 w-28 rounded-full bg-[#d8f36a]/70" />
          </div>
        </div>
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <div className="h-7 w-56 rounded-full bg-white/10 mx-auto" />
          <div className="h-16 sm:h-24 w-full max-w-xl rounded-2xl bg-white/10 mx-auto" />
          <div className="h-5 w-72 sm:w-96 rounded-lg bg-white/10 mx-auto" />
        </div>
        <div className="h-20 w-full max-w-5xl rounded-3xl bg-white/10 mx-auto" />
      </div>
      <div className="mx-auto max-w-7xl grid gap-5 sm:grid-cols-2 lg:grid-cols-3 px-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-72 rounded-[26px]" />
        ))}
      </div>
    </div>
  );
}
