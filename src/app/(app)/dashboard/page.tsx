import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">Welcome back, {user.name.split(" ")[0]}</h1>
      <p className="text-ink-muted mt-2">Your giving overview will appear here.</p>
    </div>
  );
}
