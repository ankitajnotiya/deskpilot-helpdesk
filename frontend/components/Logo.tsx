import { LifeBuoy } from "lucide-react";
import Link from "next/link";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-violet-500 shadow-lg shadow-brand-500/30">
        <LifeBuoy size={20} className="text-white" />
      </span>
      <span className="text-xl font-bold tracking-tight">DeskPilot</span>
    </Link>
  );
}
