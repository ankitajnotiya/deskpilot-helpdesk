"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, LayoutGrid, LogOut, PlusCircle, Ticket } from "lucide-react";
import Logo from "./Logo";
import { Avatar } from "./ui";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/api";

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const load = () => api<{ unread: number }>("/notifications").then((r) => setUnread(r.unread)).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    window.addEventListener("dp:notif", load);
    return () => { clearInterval(t); window.removeEventListener("dp:notif", load); };
  }, []);

  const items = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
    { href: "/tickets", label: user?.role === "admin" ? "All tickets" : "My tickets", icon: Ticket },
    { href: "/tickets/new", label: "New ticket", icon: PlusCircle },
    { href: "/notifications", label: "Notifications", icon: Bell, badge: unread },
  ];
  const active = (h: string) => (h === "/tickets" ? path === "/tickets" || /^\/tickets\/\d+/.test(path) : path === h);

  return (
    <aside className="flex h-full w-72 flex-col border-r border-white/5 bg-black/30 p-5 backdrop-blur-xl">
      <Logo href="/dashboard" />
      <p className="mb-3 mt-10 px-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
      <nav className="space-y-1.5">
        {items.map(({ href, label, icon: Icon, badge }) => (
          <Link key={href} href={href} onClick={onNavigate}
            className={`relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] transition ${active(href) ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"}`}>
            {active(href) && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-brand-400/30 bg-gradient-to-r from-brand-500/25 to-fuchsia-500/10 shadow-lg shadow-brand-500/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <Icon size={18} className="relative" />
            <span className="relative">{label}</span>
            {!!badge && <span className="relative ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1.5 text-xs font-bold text-white">{badge}</span>}
          </Link>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name || "?"} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="text-xs capitalize text-slate-500">{user?.role}</p>
          </div>
          <button aria-label="Log out" onClick={() => { logout(); router.replace("/login"); }} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
  );
}
