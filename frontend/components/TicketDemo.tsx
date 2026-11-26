"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare } from "lucide-react";
import { StatusBadge } from "./ui";
import type { Status } from "@/lib/types";

const FLOW: Status[] = ["open", "in_progress", "resolved"];

// Landing hero visual: a live ticket that walks through its lifecycle.
export default function TicketDemo() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % FLOW.length), 2600); return () => clearInterval(t); }, []);

  return (
    <div className="relative mx-auto h-[26rem] w-full max-w-md">
      <div className="absolute inset-0 m-auto h-72 w-72 animate-spinSlow rounded-full border border-dashed border-brand-500/25" />
      <div className="absolute inset-0 m-auto h-96 w-96 animate-spinSlow rounded-full border border-brand-500/10 [animation-direction:reverse]" />
      <div className="absolute left-4 top-4 w-64 rotate-[-6deg] animate-floaty rounded-2xl border border-white/10 bg-white/[0.05] p-4 opacity-80 backdrop-blur">
        <p className="text-xs text-slate-500">#1041 · Billing</p><p className="mt-1 text-sm font-medium">Invoice shows wrong amount</p>
      </div>
      <div className="absolute bottom-6 right-0 w-64 rotate-[5deg] animate-floaty rounded-2xl border border-white/10 bg-white/[0.05] p-4 opacity-80 backdrop-blur [animation-delay:2s]">
        <p className="text-xs text-slate-500">#1043 · Account</p><p className="mt-1 text-sm font-medium">Reset my 2FA device</p>
      </div>
      <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 ring-grad rounded-2xl bg-[#0b0e1f]/95 p-5 shadow-2xl shadow-violet-500/30 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">#1042 · Technical</span>
          <AnimatePresence mode="wait">
            <motion.div key={FLOW[i]} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.2 }}>
              <StatusBadge status={FLOW[i]} />
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="mt-3 text-lg font-semibold leading-snug">Can’t log in after password reset</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/5">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-emerald-400" animate={{ width: `${((i + 1) / FLOW.length) * 100}%` }} transition={{ duration: 0.8, ease: "easeInOut" }} />
        </div>
        <div className="mt-4 h-9">
          <AnimatePresence>
            {i >= 1 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-sm text-slate-300">
                <MessageSquare size={14} className="text-brand-300" /> Admin replied: “Looking into it now.”
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
