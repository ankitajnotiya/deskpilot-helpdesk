"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Pencil, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Avatar, CATEGORY_LABEL, ErrorNote, PriorityBadge, Skeleton, STATUS_META, StatusBadge, timeAgo } from "@/components/ui";
import { api, errText } from "@/lib/api";
import type { Activity, Comment, Status, Ticket } from "@/lib/types";

const STEPS: Status[] = ["open", "in_progress", "resolved", "closed"];
interface Detail { ticket: Ticket; comments: Comment[]; activity: Activity[] }

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", category: "other", priority: "medium" });

  const load = useCallback(() => api<Detail>(`/tickets/${id}`).then(setD).catch((e) => setErr(errText(e))), [id]);
  useEffect(() => { load(); }, [load]);

  if (err && !d) return <div className="space-y-4"><Link href="/tickets" className="text-sm text-brand-300">← Back to tickets</Link><ErrorNote>{err}</ErrorNote></div>;
  if (!d || !user) return <div className="space-y-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64" /></div>;

  const { ticket: t, comments, activity } = d;
  const admin = user.role === "admin";
  const isOwner = t.user_id === user.id;
  const canEdit = !admin && isOwner && t.status === "open";
  const canDelete = admin || canEdit;
  const stepIdx = STEPS.indexOf(t.status);

  const patch = async (b: object) => {
    setErr("");
    try { await api(`/tickets/${t.id}`, { method: "PATCH", body: b }); await load(); setEditing(false); } catch (e) { setErr(errText(e)); }
  };
  const del = async () => {
    if (!confirm("Delete this ticket permanently?")) return;
    try { await api(`/tickets/${t.id}`, { method: "DELETE" }); router.replace("/tickets"); } catch (e) { setErr(errText(e)); }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!body.trim()) return;
    setSending(true); setErr("");
    try { await api(`/tickets/${t.id}/comments`, { method: "POST", body: { body } }); setBody(""); await load(); } catch (x) { setErr(errText(x)); } finally { setSending(false); }
  };
  const startEdit = () => { setForm({ title: t.title, description: t.description, category: t.category, priority: t.priority }); setEditing(true); };

  return (
    <div className="space-y-6">
      <Link href="/tickets" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><ArrowLeft size={14} /> All tickets</Link>
      {err && <ErrorNote>{err}</ErrorNote>}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="card p-6">
            {editing ? (
              <div className="space-y-4">
                <input className="input !text-lg !font-semibold" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Title" />
                <textarea rows={5} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-label="Description" />
                <div className="flex flex-wrap gap-3">
                  <select className="input !w-auto" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  <select className="input !w-auto" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{["low", "medium", "high", "urgent"].map((p) => <option key={p} value={p}>{p}</option>)}</select>
                </div>
                <div className="flex gap-2"><button className="btn-brand" onClick={() => patch(form)}><Check size={15} /> Save</button><button className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button></div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-slate-500">#{t.id}</span><StatusBadge status={t.status} /><PriorityBadge priority={t.priority} /><span className="text-xs text-slate-500">{CATEGORY_LABEL[t.category]}</span></div>
                <h1 className="mt-3 text-3xl font-bold leading-tight">{t.title}</h1>
                <p className="mt-4 whitespace-pre-wrap text-slate-300">{t.description}</p>
                <p className="mt-5 text-xs text-slate-500">Raised by {t.user_name} · {timeAgo(t.created_at)}</p>
                {(canEdit || canDelete) && (
                  <div className="mt-5 flex gap-2 border-t border-edge pt-5">
                    {canEdit && <button className="btn-ghost" onClick={startEdit}><Pencil size={14} /> Edit</button>}
                    {canDelete && <button className="btn-danger" onClick={del}><Trash2 size={14} /> Delete</button>}
                  </div>
                )}
              </>
            )}
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Conversation <span className="text-sm font-normal text-slate-500">({comments.length})</span></h2>
            <div className="mt-5 space-y-5">
              {comments.length === 0 && <p className="text-sm text-slate-500">No comments yet.</p>}
              <AnimatePresence initial={false}>
                {comments.map((c) => (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
                    <Avatar name={c.user_name} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm"><span className="font-semibold">{c.user_name}</span>{c.user_role === "admin" && <span className="ml-2 rounded-md bg-brand-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-brand-300">Admin</span>}<span className="ml-2 text-xs text-slate-500">{timeAgo(c.created_at)}</span></p>
                      <p className="mt-1 whitespace-pre-wrap rounded-xl rounded-tl-sm border border-edge bg-ink px-3.5 py-2.5 text-sm text-slate-200">{c.body}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {t.status !== "closed" ? (
              <form onSubmit={send} className="mt-6 flex gap-2">
                <input className="input" placeholder={admin ? "Reply to this ticket…" : "Add a comment…"} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
                <button className="btn-brand" disabled={sending || !body.trim()} aria-label="Send comment"><Send size={15} /></button>
              </form>
            ) : <p className="mt-5 text-sm text-slate-500">This ticket is closed.</p>}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h3 className="font-semibold">Progress</h3>
            <ol className="mt-4 space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-sm">
                  <motion.span animate={{ scale: i === stepIdx ? 1.15 : 1 }} className={`h-3 w-3 rounded-full ${i <= stepIdx ? STATUS_META[t.status].dot : "bg-white/10"}`} />
                  <span className={i <= stepIdx ? "text-slate-100" : "text-slate-500"}>{STATUS_META[s].label}</span>
                </li>
              ))}
            </ol>
          </section>

          {admin && (
            <section className="card space-y-4 p-5">
              <h3 className="font-semibold">Manage</h3>
              <label className="block text-sm"><span className="mb-1.5 block text-slate-400">Status</span>
                <select className="input" value={t.status} onChange={(e) => patch({ status: e.target.value })}>{STEPS.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select></label>
              <label className="block text-sm"><span className="mb-1.5 block text-slate-400">Priority</span>
                <select className="input" value={t.priority} onChange={(e) => patch({ priority: e.target.value })}>{["low", "medium", "high", "urgent"].map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select></label>
              <p className="text-xs text-slate-500">{t.user_name} · {t.user_email}</p>
            </section>
          )}

          <section className="card p-5">
            <h3 className="font-semibold">Activity</h3>
            <ul className="mt-4 space-y-3">
              {activity.length === 0 && <li className="text-sm text-slate-500">No activity yet.</li>}
              {activity.map((a) => (<li key={a.id} className="border-l-2 border-edge pl-3 text-sm"><p className="text-slate-300">{a.message}</p><p className="text-xs text-slate-500">{timeAgo(a.created_at)}</p></li>))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
