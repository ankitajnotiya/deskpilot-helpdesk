"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import Logo from "./Logo";
import { ErrorNote } from "./ui";
import { useAuth } from "./AuthProvider";
import { errText } from "@/lib/api";

const POINTS = ["Raise a ticket in under a minute", "Watch status move from open to resolved", "Every action leaves an audit trail"];

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const { user, login, register } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) router.replace("/dashboard"); }, [user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      if (isLogin) await login(f.email, f.password); else await register(f.name, f.email, f.password);
      router.replace("/dashboard");
    } catch (x) { setErr(errText(x)); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="dotgrid relative hidden overflow-hidden border-r border-edge bg-side p-12 lg:flex lg:flex-col">
        <Logo />
        <div className="pointer-events-none absolute -right-40 top-1/3 h-[34rem] w-[34rem] animate-spinSlow rounded-full border border-dashed border-brand-500/20" />
        <div className="pointer-events-none absolute -right-20 top-[calc(33%+10rem)] h-72 w-72 animate-spinSlow rounded-full border border-brand-500/20 [animation-direction:reverse]" />
        <div className="relative mt-auto">
          <h2 className="text-5xl font-bold leading-[1.05]">Tickets in.<br /><span className="glow-text">Answers out.</span></h2>
          <ul className="mt-8 space-y-3">
            {POINTS.map((p, i) => (
              <motion.li key={p} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.12 }} className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 size={18} className="text-emerald-400" />{p}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <motion.form onSubmit={submit} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm space-y-4">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-3xl font-bold">{isLogin ? "Welcome back" : "Create your account"}</h1>
          <p className="text-sm text-slate-400">{isLogin ? "Log in to manage your tickets." : "Start raising tickets in seconds."}</p>
          {err && <ErrorNote>{err}</ErrorNote>}
          {!isLogin && (
            <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Full name</span>
              <input required minLength={2} className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
          )}
          <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Email</span>
            <input required type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
          <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Password</span>
            <input required type="password" minLength={isLogin ? 1 : 8} className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={isLogin ? "current-password" : "new-password"} placeholder={isLogin ? "" : "At least 8 characters"} /></label>
          <button disabled={busy} className="btn-brand w-full">{busy ? <Loader2 size={16} className="animate-spin" /> : <>{isLogin ? "Log in" : "Create account"} <ArrowRight size={16} /></>}</button>
          {isLogin && (
            <div className="flex gap-2 text-xs">
              <button type="button" className="btn-ghost flex-1 !py-2" onClick={() => setF({ ...f, email: "user@deskpilot.dev", password: "User@123" })}>Fill demo user</button>
              <button type="button" className="btn-ghost flex-1 !py-2" onClick={() => setF({ ...f, email: "admin@deskpilot.dev", password: "Admin@123" })}>Fill demo admin</button>
            </div>
          )}
          <p className="text-center text-sm text-slate-400">
            {isLogin ? "New here? " : "Already registered? "}
            <Link className="font-semibold text-brand-300 hover:underline" href={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Log in"}</Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
