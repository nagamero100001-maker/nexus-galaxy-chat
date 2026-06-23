import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
});

const signUpSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "At least 8 characters").max(72),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "3–20 chars: letters, numbers, underscore"),
});

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(1, "Required").max(72),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dms", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const parsed = signUpSchema.safeParse({ email, password, username });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: parsed.data.username, display_name: parsed.data.username },
          },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success("Welcome to Nexus");
        navigate({ to: "/dms", replace: true });
      } else {
        const parsed = signInSchema.safeParse({ email, password });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
          return;
        }
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) {
          toast.error(error.message);
          return;
        }
        navigate({ to: "/dms", replace: true });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid place-items-center px-4 py-10 relative overflow-hidden">
      <div
        className="absolute inset-0 -z-10 opacity-60"
        style={{ background: "radial-gradient(60% 50% at 30% 20%, oklch(0.42 0.22 300 / 0.35), transparent), radial-gradient(50% 40% at 80% 80%, oklch(0.55 0.20 280 / 0.25), transparent)" }}
      />
      <div className="w-full max-w-md glass-strong border border-border rounded-3xl p-8 animate-float-up">
        <div className="flex items-center gap-3 mb-6">
          <div
            className="size-11 rounded-2xl grid place-items-center"
            style={{ background: "var(--gradient-prime)", boxShadow: "var(--shadow-glow-sm)" }}
          >
            <span className="font-display font-extrabold text-lg text-white">N</span>
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight">Enter the Nexus</div>
            <div className="text-xs text-muted-foreground">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          {mode === "signup" && (
            <Field
              label="Username"
              value={username}
              onChange={setUsername}
              placeholder="midnight_voyager"
              autoComplete="username"
            />
          )}
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
          />

          <button
            type="submit"
            disabled={busy}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-primary-foreground transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:translate-y-0"
            style={{ background: "var(--gradient-prime)", boxShadow: "var(--shadow-glow-sm)" }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-5 w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {mode === "signin"
            ? "New to Nexus? Create an account"
            : "Already have an account? Sign in"}
        </button>

        <div className="mt-6 text-center text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">← back</Link>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full px-3 py-2.5 text-sm rounded-xl bg-muted/50 border border-border focus:outline-none focus:border-primary/50 placeholder:text-muted-foreground/60"
      />
    </label>
  );
}
