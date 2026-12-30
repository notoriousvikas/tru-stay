"use client";

import { useEffect, useState } from "react";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { formatTimestamp } from "@/lib/utils";

interface LogEntry {
  id: string;
  route: string;
  method: string;
  statusCode: number;
  durationMs: number;
  service: string;
  errorMessage?: string;
  timestamp: string;
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [summary, setSummary] = useState<{ total: number; errors: number; avgMs: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/logs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setSummary(d.summary);
        setLogs([...(d.memoryLogs ?? []), ...(d.dbLogs ?? [])].slice(0, 80));
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">API Usage & Errors</h1>
        <p className="text-sm text-[#5c665f]">Sanitized telemetry only — API keys, passwords, and connection strings are redacted automatically.</p>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4">
            <div className="text-xs text-[#5c665f]">Recorded Calls</div>
            <div className="font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{summary.total}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-[#5c665f]">Errors (4xx/5xx)</div>
            <div className="font-display text-2xl font-extrabold text-[#b91c1c] tabular-nums">{summary.errors}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-[#5c665f]">Average Duration</div>
            <div className="font-display text-2xl font-extrabold text-[#102c26] tabular-nums">{summary.avgMs} ms</div>
          </Card>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : logs.length === 0 ? (
        <Card className="p-6 text-sm text-[#5c665f]">No API events logged in this server session yet.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#ebe6d8] uppercase tracking-wide text-[#5c665f]">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd8c7]">
                {logs.map((l, i) => (
                  <tr key={`${l.id}-${i}`} className="hover:bg-[#f5f2e9]">
                    <td className="px-4 py-2.5 text-[#5c665f] whitespace-nowrap">{formatTimestamp(l.timestamp)}</td>
                    <td className="px-4 py-2.5 uppercase font-semibold text-[#334155]">{l.service}</td>
                    <td className="px-4 py-2.5 font-mono text-[#102c26]">{l.method} {l.route}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={l.statusCode >= 400 ? "danger" : "success"}>{l.statusCode}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{l.durationMs}ms</td>
                    <td className="px-4 py-2.5 text-[#5c665f] truncate max-w-xs">{l.errorMessage || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
