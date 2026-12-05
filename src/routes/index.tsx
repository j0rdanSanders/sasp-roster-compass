import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SASP Personnel Records — San Andreas State Police" },
      {
        name: "description",
        content: "Restricted personnel records system for the San Andreas State Police, 17th Street.",
      },
    ],
  }),
  component: Cover,
});

function Cover() {
  return (
    <main className="shell-grid relative flex min-h-screen items-center overflow-hidden bg-surface-deep px-6 py-16">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="label-caps flex items-center gap-2 text-primary">
            <ShieldCheck className="size-4" aria-hidden="true" />
            17th Street · Restricted system
          </p>
          <h1 className="mt-5 font-display text-6xl font-bold uppercase leading-[0.92] tracking-wide md:text-8xl">
            San Andreas
            <br />
            State Police
          </h1>
          <p className="mt-4 font-display text-2xl uppercase tracking-[0.2em] text-muted-foreground">
            Personnel Records Division
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
            Personnel files, action requests, cadet training and disciplinary records. Access is limited to
            authorised members; every change is logged.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/dashboard">Open the records system</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto hidden h-80 w-full max-w-md lg:block" aria-hidden="true">
          {[0, 1, 2].map((layer) => (
            <div
              key={layer}
              className="absolute inset-x-0"
              style={{ top: `${layer * 30}px`, transform: `rotate(${(layer - 1) * 1.6}deg)` }}
            >
              <div className="folder-tab h-7 w-36 bg-manila-dark" style={{ marginLeft: `${216 - layer * 96}px` }} />
              <div className="folder-surface on-manila h-56 rounded-sm p-7">
                {layer === 2 ? (
                  <>
                    <p className="label-caps">Personnel file</p>
                    <p className="mt-1 font-display text-3xl font-semibold uppercase tracking-wide">Confidential</p>
                    <span className="stamp mt-8 inline-block text-lg">Authorised only</span>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
