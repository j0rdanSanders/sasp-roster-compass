import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AuthFrame } from "@/components/auth-frame";
import { Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/format";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — SASP Personnel Records" },
      { name: "description", content: "Sign in to the San Andreas State Police personnel records system." },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const COPY: Record<Mode, { tab: string; title: string; intro: string; submit: string }> = {
  signin: {
    tab: "Sign in",
    title: "Identify yourself",
    intro: "Sign in with the account an Administrator has approved.",
    submit: "Sign in",
  },
  signup: {
    tab: "New account",
    title: "Request access",
    intro: "Create an account. An Administrator assigns your role before you can see any records.",
    submit: "Create account",
  },
  forgot: {
    tab: "Password reset",
    title: "Reset your password",
    intro: "Enter your email and we'll send a link to choose a new password.",
    submit: "Send reset link",
  },
};

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const copy = COPY[mode];

  // Already signed in (or just back from Google / Lovable): go straight in.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function submit() {
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { full_name: name.trim() } },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/dashboard", replace: true });
        else setNotice("Check your email and open the confirmation link to finish creating your account.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/dashboard", replace: true });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame tab={copy.tab} title={copy.title} intro={copy.intro}>
      {notice ? (
        <p role="status" className="mb-4 border border-success/40 bg-success/10 px-3 py-2 text-sm">
          {notice}
        </p>
      ) : null}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {mode === "signup" ? (
          <Field label="Name" htmlFor="name" required>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </Field>
        ) : null}
        <Field label="Email" htmlFor="email" required>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        {mode !== "forgot" ? (
          <Field label="Password" htmlFor="password" required>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={8}
              required
            />
          </Field>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Please wait…" : copy.submit}
        </Button>
      </form>

      {mode !== "forgot" ? (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void social("google")}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-[10px] rounded-md border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium leading-5 text-[#1F1F1F] transition-colors hover:bg-[#F2F2F2] disabled:opacity-50"
            >
              <GoogleLogo />
              Continue with Google
            </button>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full gap-[10px]"
              disabled={busy}
              onClick={() => void social("lovable")}
            >
              <LovableMark className="size-[18px]" />
              Continue with Lovable
            </Button>
          </div>
        </>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        {mode === "signin" ? (
          <>
            <button type="button" className="cursor-pointer text-primary underline-offset-4 hover:underline" onClick={() => setMode("signup")}>
              Create an account
            </button>
            <button type="button" className="cursor-pointer text-primary underline-offset-4 hover:underline" onClick={() => setMode("forgot")}>
              Forgot password?
            </button>
          </>
        ) : (
          <button type="button" className="cursor-pointer text-primary underline-offset-4 hover:underline" onClick={() => setMode("signin")}>
            Back to sign in
          </button>
        )}
      </div>
    </AuthFrame>
  );
}
