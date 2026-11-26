"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDot, Inbox, Loader, LucideIcon, MessageSquare, Pencil, Plus, RefreshCw, Sparkles, Ticket as TicketIcon, Trash2, TrendingUp } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { CountUp, ErrorNote, PriorityBadge, PRIORITY_META, Skeleton, STATUS_META, StatusBadge, timeAgo } from "@/components/ui";
import { api, errText } from "@/lib/api";
import type { Activity, Priority, Stats, Status, Ticket } from "@/lib/types";

const EVENT_ICON: Record<string, { icon: LucideIcon; tone: string }> = {
  ticket_created: { icon: Plus, tone: "bg-sky-500/15 text-sky-300" },
  ticket_updated: { icon: Pencil, tone: "bg-indigo-500/15 text-indigo-300" },
  status_changed: { icon: RefreshCw, tone: "bg-amber-500/15 text-amber-300" },
  comment_added: { icon: MessageSquare, tone: "bg-fuchsia-500/15 text-fuchsia-300" },
  ticket_resolved: { icon: CheckCircle2, tone: "bg-emerald-500/15 text-emerald-300" },
  ticket_deleted: { icon: Trash2, tone: "bg-rose-500/15 text-rose-300" },
};
const STATUS_BAR: Record<Status, string> = { open: "bg-sky-400", in_progress: "bg-amber-400", resolved: "bg-emerald-400", closed: "bg-slate-500" };
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const fade = (i = 0) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 + i * 0.06, duration: 0.45 } });

function Donut({ pct }: { pct: number }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  return (
    <div className="relative h-40 w-40">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#818cf8" /><stop offset="100%" stopColor="#34d399" /></linearGradient></defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="10" />
        <motion.circle cx="60" cy="60" r={r} fill="none" stroke="url(#dg)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference * (1 - pct / 100) }} transition={{ duration: 1.2, ease: "easeOut" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><p className="font-display text-4xl font-extrabold"><CountUp value={pct} />%</p><p className="text-xs text-slate-500">resolved</p></div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const [stats, setStats] = useState<Stats | null>(null);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const [recent, setRecent] = useState<Ticket[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      api<Stats>("/stats"),
      api<{ data: Activity[] }>("/activity?limit=7"),
      api<{ data: Ticket[] }>("/tickets?limit=6&sort=updated_at&order=desc"),
    ]).then(([s, a, t]) => { setStats(s); setActivity(a.data); setRecent(t.data); }).catch((e) => setErr(errText(e)));
  }, []);

  const by = (k: Status) => stats?.byStatus[k] || 0;
  const done = by("resolved") + by("closed");
  const pct = stats?.total ? Math.round((done / stats.total) * 100) : 0;
  const weekTotal = stats?.daily.reduce((a, d) => a + d.count, 0) || 0;
  const max = Math.max(1, ...(stats?.daily.map((d) => d.count) || [1]));
  const attention = (recent || []).filter((t) => (t.priority === "urgent" || t.priority === "high") && (t.status === "open" || t.status === "in_progress"));

  const cards = stats && [
    { label: "Total tickets", v: stats.total, icon: Inbox, grad: "from-brand-500 to-violet-500", glow: "shadow-brand-500/30", hint: `${weekTotal} this week` },
    { label: "Open", v: by("open"), icon: CircleDot, grad: "from-sky-500 to-cyan-400", glow: "shadow-sky-500/30", hint: "Waiting for a reply" },
    { label: "In progress", v: by("in_progress"), icon: Loader, grad: "from-amber-500 to-orange-400", glow: "shadow-amber-500/30", hint: "Being worked on" },
    { label: "Resolved", v: done, icon: CheckCircle2, grad: "from-emerald-500 to-teal-400", glow: "shadow-emerald-500/30", hint: `${pct}% of all tickets` },
  ];

  const actions = admin
    ? [{ href: "/tickets?status=open", t: "Review open tickets", d: "Start with the oldest", icon: Inbox }, { href: "/tickets", t: "Browse all tickets", d: "Filter by user or priority", icon: TicketIcon }, { href: "/notifications", t: "Activity log", d: "See what changed", icon: RefreshCw }]
    : [{ href: "/tickets/new", t: "Raise a new ticket", d: "Describe your problem", icon: Plus }, { href: "/tickets", t: "My tickets", d: "Track every request", icon: TicketIcon }, { href: "/notifications", t: "Updates", d: "Replies and status changes", icon: MessageSquare }];

  return (
    <div className="space-y-6">
      {err && <ErrorNote>{err}</ErrorNote>}

      {/* Hero */}
      <motion.section {...fade(0)} className="card ring-grad relative overflow-hidden bg-gradient-to-br from-brand-600/30 via-violet-600/10 to-transparent p-8 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 animate-spinSlow rounded-full border border-dashed border-brand-400/30" />
        <div className="pointer-events-none absolute -right-4 top-6 h-48 w-48 animate-spinSlow rounded-full border border-white/10 [animation-direction:reverse]" />
        <div className="pointer-events-none absolute right-28 top-14 h-3.5 w-3.5 animate-floaty rounded-full bg-fuchsia-400" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl" />
        <p className="relative flex items-center gap-2 text-sm font-medium text-emerald-300"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />{stats ? `${by("open")} ticket${by("open") === 1 ? "" : "s"} waiting for a reply` : "Loading your desk…"}</p>
        <h1 className="relative mt-3 text-4xl font-extrabold leading-[1.05] sm:text-6xl">{greeting()}, {user?.name.split(" ")[0]}.<br /><span className="glow-text">{admin ? "Let’s clear the queue." : "We’re on it."}</span></h1>
        <p className="relative mt-4 max-w-lg text-slate-300">{admin ? "Every ticket from every user, with what needs attention first." : "Track your requests and see replies from the support team in one place."}</p>
        <div className="relative mt-7 flex flex-wrap gap-3">
          <Link href={admin ? "/tickets?status=open" : "/tickets/new"} className="btn-primary">{admin ? "Review open tickets" : "Raise a ticket"} <ArrowRight size={16} /></Link>
          <Link href="/tickets" className="btn-ghost">{admin ? "All tickets" : "My tickets"}</Link>
        </div>
      </motion.section>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {!cards ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />) : cards.map(({ label, v, icon: Icon, grad, glow, hint }, i) => (
          <motion.div key={label} {...fade(i + 1)} className="card group relative overflow-hidden p-5 transition hover:-translate-y-1 hover:border-white/25">
            <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${grad} opacity-20 blur-2xl transition group-hover:opacity-40`} />
            <div className="relative flex items-center justify-between"><p className="text-sm text-slate-400">{label}</p><span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${grad} text-white shadow-lg ${glow}`}><Icon size={17} /></span></div>
            <p className="relative mt-4 font-display text-5xl font-extrabold"><CountUp value={v} /></p>
            <p className="relative mt-1 text-xs text-slate-500">{hint}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 md:grid-cols-3">
        {actions.map(({ href, t, d, icon: Icon }, i) => (
          <motion.div key={t} {...fade(i + 5)}>
            <Link href={href} className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:border-brand-400/40 hover:bg-white/[0.06]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300 transition group-hover:bg-brand-500 group-hover:text-white"><Icon size={18} /></span>
              <div className="min-w-0 flex-1"><p className="font-semibold">{t}</p><p className="text-sm text-slate-500">{d}</p></div>
              <ArrowRight size={16} className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-brand-300" />
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <motion.div {...fade(7)} className="card p-6">
          <div className="flex items-start justify-between">
            <div><h3 className="text-lg font-bold">Tickets this week</h3><p className="text-sm text-slate-500">Created per day</p></div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300"><TrendingUp size={13} />{weekTotal} in 7 days</span>
          </div>
          <div className="mt-8 flex h-44 items-end gap-3">
            {(stats?.daily || []).map((d, i) => (
              <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="absolute -top-1 rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-slate-900 opacity-0 transition group-hover:opacity-100">{d.count}</span>
                <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(5, (d.count / max) * 88)}%` }} transition={{ duration: 0.7, delay: 0.2 + i * 0.05, ease: "easeOut" }}
                  className={`w-full rounded-t-xl ${d.count ? "bg-gradient-to-t from-brand-600 via-violet-500 to-fuchsia-400 shadow-lg shadow-violet-500/20" : "bg-white/5"}`} />
                <span className="text-xs text-slate-500">{d.day}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div {...fade(8)} className="card flex flex-col items-center p-6">
          <h3 className="self-start text-lg font-bold">Resolution rate</h3>
          <div className="my-5"><Donut pct={pct} /></div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/5">
            {(Object.keys(STATUS_BAR) as Status[]).map((s) => <motion.div key={s} className={STATUS_BAR[s]} initial={{ width: 0 }} animate={{ width: `${stats?.total ? (by(s) / stats.total) * 100 : 0}%` }} transition={{ duration: 0.9 }} />)}
          </div>
          <div className="mt-4 grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {(Object.keys(STATUS_BAR) as Status[]).map((s) => <span key={s} className="flex items-center gap-2 text-slate-400"><i className={`h-2 w-2 rounded-full ${STATUS_BAR[s]}`} />{STATUS_META[s].label}<b className="ml-auto text-slate-200">{by(s)}</b></span>)}
          </div>
        </motion.div>
      </div>

      {/* Recent tickets + priority */}
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <motion.div {...fade(9)} className="card p-6">
          <div className="flex items-center justify-between"><h3 className="text-lg font-bold">Recently updated</h3><Link href="/tickets" className="text-sm font-medium text-brand-300 hover:underline">View all</Link></div>
          <div className="mt-4 divide-y divide-white/5">
            {!recent ? <Skeleton className="h-40" /> : recent.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">No tickets yet. <Link href="/tickets/new" className="text-brand-300 hover:underline">Raise your first one</Link></div>
            ) : recent.map((t) => (
              <Link key={t.id} href={`/tickets/${t.id}`} className="-mx-3 flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-white/5">
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{t.title}</p><p className="text-xs text-slate-500">#{t.id}{admin && ` · ${t.user_name}`} · {timeAgo(t.updated_at)}</p></div>
                <span className="hidden sm:block"><PriorityBadge priority={t.priority} /></span><StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
        </motion.div>

        <div className="space-y-4">
          <motion.div {...fade(10)} className="card p-6">
            <h3 className="text-lg font-bold">By priority</h3>
            <div className="mt-5 space-y-4">
              {(["urgent", "high", "medium", "low"] as Priority[]).map((p) => {
                const n = stats?.byPriority[p] || 0;
                return (
                  <div key={p}>
                    <div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-300">{PRIORITY_META[p].label}</span><span className="font-semibold text-slate-400">{n}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500" initial={{ width: 0 }} animate={{ width: `${stats?.total ? (n / stats.total) * 100 : 0}%` }} transition={{ duration: 0.8 }} /></div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          <motion.div {...fade(11)} className={`card p-5 ${attention.length ? "border-rose-500/30 bg-rose-500/[0.05]" : "border-emerald-500/20 bg-emerald-500/[0.04]"}`}>
            {attention.length ? (
              <>
                <p className="flex items-center gap-2 font-bold text-rose-200"><AlertTriangle size={16} />Needs attention</p>
                <ul className="mt-3 space-y-2 text-sm">{attention.slice(0, 3).map((t) => <li key={t.id}><Link href={`/tickets/${t.id}`} className="flex items-center justify-between gap-3 text-slate-200 hover:text-white"><span className="truncate">{t.title}</span><PriorityBadge priority={t.priority} /></Link></li>)}</ul>
              </>
            ) : (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-200"><Sparkles size={16} />Nothing urgent right now. Nice and calm.</p>
            )}
          </motion.div>
        </div>
      </div>

      {/* Activity timeline */}
      <motion.div {...fade(12)} className="card p-6">
        <div className="flex items-center justify-between"><h3 className="text-lg font-bold">Recent activity</h3><Link href="/notifications" className="text-sm font-medium text-brand-300 hover:underline">Full log</Link></div>
        <div className="relative mt-5">
          <div className="absolute bottom-3 left-[17px] top-3 w-px bg-gradient-to-b from-brand-500/50 to-transparent" />
          {!activity ? <Skeleton className="h-40" /> : activity.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Nothing yet. Activity shows up as tickets move.</p> : (
            <ul className="space-y-4">
              {activity.map((a, i) => {
                const m = EVENT_ICON[a.event_type] || EVENT_ICON.ticket_updated; const Icon = m.icon;
                return (
                  <motion.li key={a.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.05 }} className="relative flex items-center gap-4">
                    <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full ring-4 ring-[#05060f] ${m.tone}`}><Icon size={15} /></span>
                    <p className="flex-1 text-sm text-slate-200">{a.message}</p>
                    <span className="shrink-0 text-xs text-slate-500">{timeAgo(a.created_at)}</span>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.div>
    </div>
  );
}