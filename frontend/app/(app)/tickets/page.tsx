"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, MessageSquare, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { CATEGORY_LABEL, ErrorNote, PriorityBadge, Skeleton, StatusBadge, timeAgo } from "@/components/ui";
import { api, errText } from "@/lib/api";
import type { Ticket } from "@/lib/types";

interface Res { data: Ticket[]; pagination: { page: number; pages: number; total: number } }
interface UserRow { id: number; name: string }

export default function Tickets() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const [f, setF] = useState({ search: "", status: "", priority: "", userId: "", sort: "created_at", order: "desc" });
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Res | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => { const t = setTimeout(() => { setDebounced(f.search); setPage(1); }, 300); return () => clearTimeout(t); }, [f.search]);
  useEffect(() => { if (admin) api<{ data: UserRow[] }>("/admin/users").then((r) => setUsers(r.data)).catch(() => {}); }, [admin]);

  useEffect(() => {
    const p = new URLSearchParams({ page: String(page), limit: "8", sort: f.sort, order: f.order });
    if (debounced) p.set("search", debounced);
    (["status", "priority", "userId"] as const).forEach((k) => f[k] && p.set(k, f[k]));
    setErr("");
    api<Res>(`/tickets?${p}`).then(setRes).catch((e) => setErr(errText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, f.status, f.priority, f.userId, f.sort, f.order, page]);

  const set = (k: string, v: string) => { setF((s) => ({ ...s, [k]: v })); setPage(1); };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{admin ? "All tickets" : "My tickets"}</h1>
          <p className="mt-1 text-slate-400">{res ? `${res.pagination.total} ticket${res.pagination.total === 1 ? "" : "s"}` : "Loading…"}</p>
        </div>
        <Link href="/tickets/new" className="btn-brand"><Plus size={16} /> New ticket</Link>
      </div>

      <div className="card flex flex-wrap gap-3 p-4">
        <div className="relative min-w-52 flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input !pl-10" placeholder="Search title or description" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} aria-label="Search" />
        </div>
        <select className="input !w-auto" value={f.status} onChange={(e) => set("status", e.target.value)} aria-label="Status">
          <option value="">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option>
        </select>
        <select className="input !w-auto" value={f.priority} onChange={(e) => set("priority", e.target.value)} aria-label="Priority">
          <option value="">All priorities</option><option value="urgent">Urgent</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        {admin && (
          <select className="input !w-auto" value={f.userId} onChange={(e) => set("userId", e.target.value)} aria-label="User">
            <option value="">All users</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        <select className="input !w-auto" value={`${f.sort}:${f.order}`} onChange={(e) => { const [s, o] = e.target.value.split(":"); setF({ ...f, sort: s, order: o }); setPage(1); }} aria-label="Sort">
          <option value="created_at:desc">Newest first</option><option value="created_at:asc">Oldest first</option><option value="updated_at:desc">Recently updated</option><option value="priority:desc">Highest priority</option>
        </select>
      </div>

      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="space-y-3">
        {!res ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />) : res.data.length === 0 ? (
          <div className="card p-12 text-center text-slate-400">No tickets match. <Link href="/tickets/new" className="text-brand-300 hover:underline">Raise one</Link></div>
        ) : (
          <AnimatePresence mode="popLayout">
            {res.data.map((t, i) => (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.04 }}>
                <Link href={`/tickets/${t.id}`} className="card block p-5 transition hover:border-brand-500/40 hover:bg-panel">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">#{t.id} · {CATEGORY_LABEL[t.category]}{admin && ` · ${t.user_name}`}</p>
                      <h3 className="mt-1 truncate text-lg font-semibold">{t.title}</h3>
                      <p className="mt-1 line-clamp-1 text-sm text-slate-400">{t.description}</p>
                    </div>
                    <div className="flex items-center gap-2"><PriorityBadge priority={t.priority} /><StatusBadge status={t.status} /></div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500"><span>Updated {timeAgo(t.updated_at)}</span><span className="flex items-center gap-1"><MessageSquare size={12} />{t.comment_count}</span></div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {res && res.pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button className="btn-ghost !p-2.5" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span className="text-sm text-slate-400">Page {res.pagination.page} of {res.pagination.pages}</span>
          <button className="btn-ghost !p-2.5" disabled={page >= res.pagination.pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
