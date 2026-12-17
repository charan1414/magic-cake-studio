import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Sign in — C & It's Magic" },
      { name: "description", content: "Sign in or create your account with C & It's Magic to save cakes, addresses and orders." },
      { property: "og:title", content: "Sign in — C & It's Magic" },
      { property: "og:description", content: "Your account for the C & It's Magic experience." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "forgot-password">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [code, setCode] = useState("");
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !otpStep) navigate({ to: "/account" });
  }, [user, otpStep, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "forgot-password") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setResetSent(true);
        return;
      }

      if (mode === "sign-up") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/account`,
            data: { full_name: fullName, phone },
          },
        });
        if (error) throw error;
        toast.success("Welcome. Check your inbox to verify.");
      } else {
        // Step 1: check the password, then require an emailed code before the session is kept.
        setOtpStep(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { setOtpStep(false); throw error; }
        await supabase.auth.signOut();
        const { error: otpErr } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
        if (otpErr) { setOtpStep(false); throw otpErr; }
        toast.success("Password OK. We emailed you a login code.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
    setLoading(false);
    if (error) return toast.error(error.message);
    setOtpStep(false);
    toast.success("Signed in");
    navigate({ to: "/account" });
  };

  const resend = async () => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) toast.error(error.message);
    else toast.success("New code sent");
  };

  const signInWithGoogle = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) throw result.error;
      if (!result.redirected) navigate({ to: "/account" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 pt-24 md:grid-cols-2">
      {/* Poster */}
      <div className="relative hidden overflow-hidden md:block">
        <div className="absolute inset-0 bg-gradient-to-br from-cocoa/40 via-ink to-ink" />
        <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-primary/20 blur-[100px]" />
        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-2 text-cream">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-primary/40 text-primary"><Sparkles className="h-4 w-4" /></span>
            <span className="font-display text-lg">C &amp; It's <span className="italic gold-text">Magic</span></span>
          </div>
          <div>
            <p className="eyebrow">Welcome</p>
            <h1 className="mt-4 font-display text-6xl leading-[1.02] text-cream">
              Your seat at the <span className="italic gold-text">chef's table</span>.
            </h1>
            <p className="mt-5 max-w-md text-sm text-muted-foreground">
              Save your favourite cakes, track orders in real time, and unlock loyalty rewards.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} C &amp; It's Magic — Malur</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-16 md:px-12">
        <div className="w-full max-w-md">
          {mode === "forgot-password" ? (
            <div className="mb-8">
              <p className="eyebrow">Account recovery</p>
              <h2 className="mt-2 font-display text-3xl text-cream">Reset your password</h2>
              <p className="mt-2 text-sm text-muted-foreground">Enter the email address on your account and we’ll send a secure reset link.</p>
            </div>
          ) : (
            <div className="mb-8 flex gap-1 rounded-full border border-border p-1">
              <button onClick={() => { setMode("sign-in"); setResetSent(false); }} className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-all ${mode === "sign-in" ? "bg-primary text-primary-foreground" : "text-cream/70"}`}>Sign in</button>
              <button onClick={() => { setMode("sign-up"); setResetSent(false); }} className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-all ${mode === "sign-up" ? "bg-primary text-primary-foreground" : "text-cream/70"}`}>Create account</button>
            </div>
          )}

          {!otpStep && mode !== "forgot-password" && (
            <div className="mb-6 space-y-5">
              <Button
                type="button"
                variant="outline"
                className="google-auth-button h-11 w-full rounded-full"
                onClick={signInWithGoogle}
                disabled={loading}
                aria-busy={loading}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                <span>Continue with Google</span>
              </Button>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span>or continue with email</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            </div>
          )}

          {mode === "forgot-password" ? (
            resetSent ? (
              <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5 text-center">
                <p className="font-display text-2xl text-cream">Check your inbox</p>
                <p className="mt-2 text-sm text-muted-foreground">If an account matches that email, password reset instructions will arrive shortly.</p>
                <button
                  type="button"
                  onClick={() => { setMode("sign-in"); setResetSent(false); }}
                  className="btn-outline-gold btn-outline-gold-hover mt-5 w-full rounded-full py-3 text-sm font-semibold"
                >
                  Back to sign in
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <Field label="Email" type="email" value={email} onChange={setEmail} required icon={<Mail className="h-4 w-4" />} />
                <button type="submit" disabled={loading} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                  {loading ? "Please wait…" : "Send reset link"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("sign-in")}
                  className="w-full py-2 text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  Back to sign in
                </button>
              </form>
            )
          ) : otpStep ? (
            <form onSubmit={verifyCode} className="space-y-4">
              <p className="text-xs text-muted-foreground">Enter the code we emailed to <span className="text-cream">{email}</span>.</p>
              <Field label="Login code" value={code} onChange={setCode} required minLength={6} />
              <button type="submit" disabled={loading || code.trim().length < 6} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                {loading ? "Please wait…" : "Verify & sign in"}
              </button>
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <button type="button" onClick={resend} className="hover:text-primary">Resend code</button>
                <button type="button" onClick={() => { setOtpStep(false); setCode(""); }} className="hover:text-primary">Back</button>
              </div>
            </form>
          ) : (
          <form onSubmit={submit} className="space-y-4">
            {mode === "sign-up" && (
              <>
                <Field label="Full name" value={fullName} onChange={setFullName} required />
                <Field label="Phone" type="tel" value={phone} onChange={setPhone} />
              </>
            )}
            <Field label="Email" type="email" value={email} onChange={setEmail} required icon={<Mail className="h-4 w-4" />} />
            <Field label="Password" type="password" value={password} onChange={setPassword} required minLength={6} />
            {mode === "sign-in" && (
              <div className="-mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => { setResetSent(false); setMode("forgot-password"); }}
                  className="text-xs text-primary transition-colors hover:text-cream"
                >
                  Forgot password?
                </button>
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
              {loading ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
            </button>
          </form>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing you agree to our <Link to="/terms" className="text-primary hover:underline">Terms</Link> and <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required, minLength, icon }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; minLength?: number; icon?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          minLength={minLength}
          className={`w-full rounded-xl border border-border bg-input/50 py-3 text-sm text-cream placeholder:text-muted-foreground focus:border-primary focus:outline-none ${icon ? "pl-10 pr-3" : "px-3"}`}
        />
      </div>
    </label>
  );
}