"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCheck } from "lucide-react";
import { ErrorNote, Skeleton, timeAgo } from "@/components/ui";
import { api, errText } from "@/lib/api";
import type { Activity, Notification } from "@/lib/types";

export default function Notifications() {
  const [tab, setTab] = useState<"notifications" | "activity">("notifications");
  const [notes, setNotes] = useState<Notification[] | null>(null);
  const [acts, setActs] = useState<Activity[] | null>(null);
  const [err, setErr] = useState("");

  const loadNotes = () => api<{ data: Notification[] }>("/notifications").then((r) => setNotes(r.data)).catch((e) => setErr(errText(e)));
  useEffect(() => {
    loadNotes();
    api<{ data: Activity[] }>("/activity?limit=50").then((r) => setActs(r.data)).catch((e) => setErr(errText(e)));
  }, []);

  const readAll = async () => { await api("/notifications/read-all", { method: "PATCH" }); await loadNotes(); window.dispatchEvent(new Event("dp:notif")); };
  const list = tab === "notifications" ? notes : acts;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-end justify-between">
        <div><h1 className="text-4xl font-bold">Updates</h1><p className="mt-1 text-slate-400">Notifications for you, and the activity log behind them.</p></div>
        {tab === "notifications" && <button className="btn-ghost" onClick={readAll}><CheckCheck size={15} /> Mark all read</button>}
      </div>
      <div className="inline-flex rounded-xl border border-edge p-1">
        {(["notifications", "activity"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`relative rounded-lg px-4 py-2 text-sm font-medium capitalize ${tab === k ? "text-white" : "text-slate-400"}`}>
            {tab === k && <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-brand-500/20" />}
            <span className="relative">{k === "activity" ? "Activity log" : k}</span>
          </button>
        ))}
      </div>
      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="card divide-y divide-edge">
        {!list ? <Skeleton className="m-4 h-40" /> : list.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">Nothing here yet.</p> : list.map((n, i) => {
          const unread = "is_read" in n && !n.is_read;
          const row = (
            <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }} className={`flex items-center gap-3 px-5 py-4 text-sm ${unread ? "bg-brand-500/5" : ""}`}>
              <span className={`h-2 w-2 shrink-0 rounded-full ${unread ? "bg-brand-400" : "bg-slate-600"}`} />
              <span className="flex-1 text-slate-200">{n.message}</span>
              <span className="text-xs text-slate-500">{timeAgo(n.created_at)}</span>
            </motion.div>
          );
          return n.ticket_id ? <Link key={`${tab}${n.id}`} href={`/tickets/${n.ticket_id}`} className="block hover:bg-white/[.02]">{row}</Link> : <div key={`${tab}${n.id}`}>{row}</div>;
        })}
      </div>
    </div>
  );
}
