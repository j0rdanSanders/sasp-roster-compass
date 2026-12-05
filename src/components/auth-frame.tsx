import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** Sign-in pages: a paper form clipped inside a manila folder. */
export function AuthFrame({ tab, title, intro, children }: { tab: string; title: string; intro: string; children: ReactNode }) {
  return (
    <main className="shell-grid flex min-h-screen items-center justify-center bg-surface-deep px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 block text-center">
          <span className="label-caps text-primary">San Andreas State Police</span>
          <span className="block font-display text-3xl font-semibold uppercase tracking-wide">Personnel Records</span>
        </Link>
        <div className="on-manila folder-tab ml-5 flex h-7 w-40 items-center justify-center bg-manila-dark">
          <span className="label-caps">{tab}</span>
        </div>
        <div className="folder-surface rounded-sm p-3">
          <div className="paper rounded-xs p-6 shadow-paper sm:p-8">
            <h1 className="font-display text-3xl font-semibold uppercase leading-none tracking-wide">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{intro}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Restricted system. Access attempts and record changes are logged.
        </p>
      </div>
    </main>
  );
}
