"use client";
import { animate } from "framer-motion";
import { useEffect, useRef } from "react";
import type { Category, Priority, Status } from "@/lib/types";

export const STATUS_META: Record<Status, { label: string; cls: string; dot: string }> = {
  open: { label: "Open", cls: "border-sky-400/25 bg-sky-400/10 text-sky-300", dot: "bg-sky-400" },
  in_progress: { label: "In progress", cls: "border-amber-400/25 bg-amber-400/10 text-amber-300", dot: "bg-amber-400" },
  resolved: { label: "Resolved", cls: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300", dot: "bg-emerald-400" },
  closed: { label: "Closed", cls: "border-slate-400/20 bg-slate-400/10 text-slate-400", dot: "bg-slate-500" },
};
export const PRIORITY_META: Record<Priority, { label: string; cls: string }> = {
  low: { label: "Low", cls: "text-slate-400 border-slate-500/25 bg-slate-500/10" },
  medium: { label: "Medium", cls: "text-indigo-300 border-indigo-400/25 bg-indigo-400/10" },
  high: { label: "High", cls: "text-orange-300 border-orange-400/25 bg-orange-400/10" },
  urgent: { label: "Urgent", cls: "text-rose-300 border-rose-400/30 bg-rose-400/10" },
};
export const CATEGORY_LABEL: Record<Category, string> = {
  technical: "Technical", billing: "Billing", account: "Account", feature_request: "Feature request", other: "Other",
};

export function StatusBadge({ status }: { status: Status }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />{m.label}
    </span>
  );
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  const m = PRIORITY_META[priority];
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>{m.label}</span>;
}

export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const c = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => { if (ref.current) ref.current.textContent = String(Math.round(v)); } });
    return () => c.stop();
  }, [value]);
  return <span ref={ref}>0</span>;
}

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-xl bg-white/5 ${className}`} />
);

export const ErrorNote = ({ children }: { children: React.ReactNode }) => (
  <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">{children}</div>
);

export const Avatar = ({ name, size = 36 }: { name: string; size?: number }) => (
  <div style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-violet-500 text-xs font-bold text-white">
    {name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
  </div>
);
