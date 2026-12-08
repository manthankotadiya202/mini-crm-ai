import type { Metadata } from "next";
import { Suspense } from "react";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

async function LoginFormWithRedirect({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const target = typeof next === "string" ? safeRedirectPath(next) : undefined;
  return <LoginForm next={target} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-evergreen text-3xl">Sign in to Mini CRM</h1>
        <p className="text-ink-muted mt-2">Use the account your organization gave you.</p>
        <Suspense fallback={<div className="mt-8 h-72" />}>
          <LoginFormWithRedirect {...props} />
        </Suspense>
        {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? (
          <div className="border-line bg-surface mt-6 rounded-md border p-4 text-sm">
            <p className="font-medium">Demo accounts</p>
            <p className="text-ink-muted mt-1">
              Admin: admin@example.com
              <br />
              Viewer: viewer@example.com
              <br />
              Password for both: <span className="font-mono">demo-password</span>
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
