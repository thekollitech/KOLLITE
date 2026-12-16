"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const INITIAL_MEMBERS = [
  { name: "Avery Patel", email: "avery@workspace.example", role: "Owner" },
  { name: "Morgan Lee", email: "morgan@workspace.example", role: "Editor" },
  { name: "Sam Rivera", email: "sam@workspace.example", role: "Reviewer" }
];

export function TeamsView() {
  const [members, setMembers] = React.useState(INITIAL_MEMBERS);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setMembers((prev) => [
      ...prev,
      { name: email.split("@")[0] ?? "Member", email: email.trim(), role: "Reviewer" }
    ]);
    setEmail("");
    setInviteOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Teams</h1>
          <p className="mt-0.5 text-sm text-charja-white/75">
            Research workspace · {members.length} members
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setInviteOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Invite
        </Button>
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {members.map((m) => (
          <div
            key={m.email}
            className="flex items-center justify-between gap-4 px-5 py-4"
          >
            <div>
              <p className="text-sm font-semibold text-charja-navy">{m.name}</p>
              <p className="text-xs text-charja-slate">{m.email}</p>
            </div>
            <StatusIndicator label={m.role} tone="neutral" />
          </div>
        ))}
      </GlassCard>

      <GlassDialog open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite member">
        <form onSubmit={handleInvite} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@company.example"
            className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Send invite
            </Button>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}
