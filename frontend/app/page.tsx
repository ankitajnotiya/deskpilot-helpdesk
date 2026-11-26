"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Bell, ClipboardList, ShieldCheck, Zap } from "lucide-react";
import Logo from "@/components/Logo";
import TicketDemo from "@/components/TicketDemo";
import { useAuth } from "@/components/AuthProvider";

const EVENTS = [
  ["Ticket created", "Admins are notified, entry added to the log"],
  ["Ticket updated", "The other party is notified of what changed"],
  ["Status changed", "Owner sees the new status instantly"],
  ["Comment added", "Reply pings the person on the other side"],
  ["Ticket resolved", "Owner gets a resolution notice, timestamp saved"],
];
const FEATURES = [
  { icon: ShieldCheck, t: "Role-based access", d: "Users only ever see their own tickets. Admins see everything and own the workflow." },
  { icon: ClipboardList, t: "Filter, sort, search", d: "Narrow by status, priority or category and page through results quickly." },
  { icon: Bell, t: "Event-driven by design", d: "Controllers emit events; handlers write activity and notifications separately." },
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="dotgrid min-h-screen">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          {user ? <Link href="/dashboard" className="btn-primary">Open dashboard</Link> : (<>
            <Link href="/login" className="btn-ghost">Log in</Link>
            <Link href="/register" className="btn-primary">Get started</Link></>)}
        </div>
      </nav>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 pt-12 lg:grid-cols-2 lg:pt-20">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl">
            Support that<br /><span className="glow-text">keeps its word.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6 max-w-md text-lg text-slate-400">
            Raise a ticket, follow it from open to resolved, and talk to the admin handling it. Nothing gets lost along the way.
          </motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-8 flex gap-3">
            <Link href="/register" className="btn-primary !px-6 !py-3">Raise a ticket <ArrowRight size={16} /></Link>
            <Link href="/login" className="btn-ghost !px-6 !py-3">I’m an admin</Link>
          </motion.div>
        </div>
        <TicketDemo />
      </section>

      <section className="border-y border-edge bg-side/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-2 text-brand-300"><Zap size={16} /><span className="text-sm font-medium">What happens behind each action</span></div>
          <h2 className="mt-3 max-w-xl text-3xl font-bold sm:text-4xl">Five events, each with a clear consequence.</h2>
          <div className="mt-10 grid gap-3 md:grid-cols-5">
            {EVENTS.map(([t, d], i) => (
              <motion.div key={t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="card p-4">
                <span className="mb-3 block h-1 w-8 rounded-full bg-brand-500" />
                <p className="font-semibold">{t}</p><p className="mt-1.5 text-sm text-slate-400">{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 py-20 md:grid-cols-3">
        {FEATURES.map(({ icon: Icon, t, d }) => (
          <div key={t} className="card p-6 transition hover:border-brand-500/40">
            <Icon className="text-brand-300" size={22} /><h3 className="mt-4 text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p>
          </div>
        ))}
      </section>
      <footer className="border-t border-edge py-8 text-center text-sm text-slate-500">DeskPilot — a mini helpdesk built with Next.js, Express and PostgreSQL.</footer>
    </div>
  );
}
