"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import Logo from "@/components/Logo";
import { useAuth } from "@/components/AuthProvider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  useEffect(() => setOpen(false), [path]);

  if (loading || !user) return <div className="grid h-screen place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" /></div>;

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen lg:block"><Sidebar /></div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <Sidebar onNavigate={() => setOpen(false)} />
          <button aria-label="Close menu" className="flex-1 bg-black/60" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-edge px-5 lg:px-10">
          <div className="lg:hidden"><Logo href="/dashboard" /></div>
          <p className="hidden text-sm text-slate-400 lg:block">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <button className="rounded-xl border border-edge p-2.5 lg:hidden" aria-label="Open menu" onClick={() => setOpen((o) => !o)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
        </header>
        <main className="mx-auto max-w-6xl px-5 py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
