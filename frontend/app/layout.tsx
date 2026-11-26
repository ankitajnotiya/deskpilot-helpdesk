import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "DeskPilot — Support tickets that actually get answered",
  description: "A mini helpdesk: raise tickets, track status, and let admins resolve them with a full activity trail.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans"><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
