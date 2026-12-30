"use client";

import { useEffect, useState } from "react";
import { Badge, Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatTimestamp } from "@/lib/utils";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  isDemoAccount: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggleActive(u: UserRow) {
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Action failed.");
      return;
    }
    toast.success(`${u.email} ${!u.isActive ? "reactivated" : "deactivated"}`);
    await load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">User Accounts</h1>
        <p className="text-sm text-[#5c665f]">Manage renter and property owner access.</p>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#ebe6d8] text-xs uppercase tracking-wide text-[#5c665f]">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfd8c7]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#f5f2e9]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#102c26]">{u.name}</div>
                      <div className="text-xs text-[#5c665f]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === "admin" ? "navy" : u.role === "owner" ? "amber" : "default"} className="capitalize">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? "success" : "danger"}>
                        {u.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5c665f]">{formatTimestamp(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== "admin" && (
                        <Button size="sm" variant={u.isActive ? "outline" : "default"} onClick={() => toggleActive(u)}>
                          {u.isActive ? "Deactivate" : "Reactivate"}
                        </Button>
                      )}
                    </td>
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
