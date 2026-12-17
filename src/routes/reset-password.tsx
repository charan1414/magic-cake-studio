import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Reset your password — C & It's Magic" },
      { name: "description", content: "Securely reset your C & It's Magic account password." },
      { property: "og:title", content: "Reset your password — C & It's Magic" },
      { property: "og:description", content: "Securely reset your C & It's Magic account password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

type RecoveryStatus = "checking" | "ready" | "invalid";

function ResetPasswordPage() {
  const [recoveryStatus, setRecoveryStatus] = useState<RecoveryStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    let recoveryEventSeen = false;
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const hasRecoveryHash = hashParams.get("type") === "recovery";

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        recoveryEventSeen = true;
        setRecoveryStatus("ready");
      }
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (!error && data.session && (hasRecoveryHash || recoveryEventSeen)) {
        setRecoveryStatus("ready");
      } else if (!recoveryEventSeen) {
        setRecoveryStatus("invalid");
      }
    }).catch(() => {
      if (mounted) setRecoveryStatus("invalid");
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Your passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      toast.success("Your password has been updated. Sign in with your new password.");
      await navigate({ to: "/auth", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn't update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="grid min-h-[70vh] place-items-center px-5 pb-20 pt-32">
      <div className="w-full max-w-md rounded-3xl border border-border/70 bg-card/60 p-7 shadow-2xl shadow-black/20 sm:p-9">
        <div className="mb-6 flex items-center gap-2 text-primary">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-primary/40 bg-primary/10">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="eyebrow">C &amp; It's Magic</span>
        </div>

        {recoveryStatus === "checking" ? (
          <div role="status" className="py-8 text-center">
            <p className="font-display text-3xl text-cream">Checking your reset link…</p>
          </div>
        ) : recoveryStatus === "invalid" ? (
          <div className="text-center">
            <LockKeyhole className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
            <h1 className="mt-4 font-display text-3xl text-cream">This reset link can’t be used</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              It may have expired or already been used. Request a fresh reset link and try again.
            </p>
            <Link to="/auth" className="btn-gold btn-gold-hover mt-7 inline-flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold">
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            <p className="eyebrow">Account recovery</p>
            <h1 className="mt-2 font-display text-3xl text-cream">Choose a new password</h1>
            <p className="mt-2 text-sm text-muted-foreground">Use at least 6 characters for your new password.</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              <label htmlFor="reset-new-password" className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">New password</span>
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-border bg-input/50 px-3 py-3 text-sm text-cream focus:border-primary focus:outline-none"
                />
              </label>
              <label htmlFor="reset-confirm-password" className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">Confirm new password</span>
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-xl border border-border bg-input/50 px-3 py-3 text-sm text-cream focus:border-primary focus:outline-none"
                />
              </label>
              <button type="submit" disabled={loading} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                {loading ? "Updating password…" : "Save new password"}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}