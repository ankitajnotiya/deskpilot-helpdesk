"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { ErrorNote } from "@/components/ui";
import { api, errText } from "@/lib/api";
import type { Ticket } from "@/lib/types";

export default function NewTicket() {
  const router = useRouter();
  const [f, setF] = useState({ title: "", description: "", category: "technical", priority: "medium" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await api<{ ticket: Ticket }>("/tickets", { method: "POST", body: f });
      router.push(`/tickets/${r.ticket.id}`);
    } catch (x) { setErr(errText(x)); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <div><h1 className="text-4xl font-bold">New ticket</h1><p className="mt-1 text-slate-400">Describe the problem. The more detail, the faster the answer.</p></div>
      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="card space-y-5 p-6">
        <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Title</span>
          <input required minLength={5} maxLength={150} className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Can’t log in after password reset" /></label>
        <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Description</span>
          <textarea required minLength={10} rows={6} className="input resize-y" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="What happened, what you expected, and any steps to reproduce." /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Category</span>
            <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              <option value="technical">Technical</option><option value="billing">Billing</option><option value="account">Account</option><option value="feature_request">Feature request</option><option value="other">Other</option>
            </select></label>
          <label className="block text-sm"><span className="mb-1.5 block text-slate-300">Priority</span>
            <select className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
            </select></label>
        </div>
      </div>
      <button disabled={busy} className="btn-brand">{busy ? <Loader2 size={16} className="animate-spin" /> : <><Send size={16} /> Submit ticket</>}</button>
    </form>
  );
}
