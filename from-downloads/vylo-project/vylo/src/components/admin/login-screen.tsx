import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { useAuth } from "@/lib/vlyo/auth";

/** Staff sign-in for /admin — email + password against Supabase Auth. */
export function AdminLogin() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Sign-in failed. Check your email and password.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-aurora opacity-25 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <BrandLogo />
          <span className="font-display text-xl font-semibold tracking-[0.06em]">VYLO</span>
          <span className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Admin
          </span>
        </div>

        <div className="rounded-3xl glass p-7 sm:p-8">
          <div className="flex items-center gap-2 text-brand-2">
            <LockKeyhole className="h-4 w-4" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em]">Staff sign-in</p>
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold">Sign in to the admin panel</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use the account a founder issued you. There is no sign-up — access is limited to VYLO
            staff.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Email
              </span>
              <input
                type="email"
                required
                autoComplete="username"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vylo.gg"
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background/60 px-3.5 text-sm outline-none transition focus:border-brand-2/60 focus:ring-2 focus:ring-brand-2/25"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Password
              </span>
              <div className="relative mt-2">
                <input
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-border bg-background/60 px-3.5 pr-11 text-sm outline-none transition focus:border-brand-2/60 focus:ring-2 focus:ring-brand-2/25"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground transition-colors hover:text-foreground"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full btn-brand text-sm font-semibold disabled:opacity-70"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {busy ? "Signing in…" : "Sign in"}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            No account? Ask a founder to issue one from Admin → Admin management. For first-time
            setup, create the Founder user in Supabase Authentication, then link it to
            <code className="mx-1 rounded bg-surface-2 px-1">public.vlyo_admins</code>
            after reviewing the SQL setup instructions.
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Lost access? Reset the password from Supabase → Authentication → Users.
        </p>
      </div>
    </div>
  );
}

/** Shown while the saved Supabase session is being restored. */
export function AdminAuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      Checking your session…
    </div>
  );
}
