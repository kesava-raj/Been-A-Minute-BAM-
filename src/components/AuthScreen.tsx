"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Mail, User } from "lucide-react";
import { AVATAR_THEMES, AVATAR_THEME_KEYS } from "@/lib/avatars";
import type { AvatarTheme } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { BamLogo } from "./BamLogo";
import { BamOrb } from "./BamOrb";
import { MobileShell } from "./MobileShell";
import { ThemeToggle } from "./ThemeProvider";

interface AuthScreenProps {
  mode?: "default" | "invite";
  redirectTo?: string;
}

export function AuthScreen({ redirectTo }: AuthScreenProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [avatarTheme, setAvatarTheme] = useState<AvatarTheme>("coral-violet");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = tab === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        tab === "signup" ? { email, password, name, avatarTheme } : { email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not start demo session.");
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <MobileShell className="justify-center px-5 py-8">
      {/* Top-right theme switcher */}
      <div className="absolute right-5 top-5 z-20">
        <ThemeToggle />
      </div>

      {/* Flowing aurora ribbons behind the glass login card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="animate-aurora-slow absolute -left-24 top-16 h-64 w-72 rounded-full opacity-60 blur-[70px]"
          style={{
            background: "linear-gradient(120deg, var(--aurora-a), transparent)",
          }}
        />
        <div
          className="animate-aurora-rev absolute -right-20 bottom-20 h-72 w-72 rounded-full opacity-55 blur-[80px]"
          style={{
            background: "linear-gradient(140deg, var(--aurora-c), var(--aurora-b), transparent)",
          }}
        />
      </div>

      <div className="relative z-10 space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <BamLogo variant="hero" size={76} showTagline />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.05 }}
          className="rounded-[2rem] glass-panel p-6"
        >
          <div className="mb-5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {tab === "login" ? "Login" : "Sign up"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {tab === "login" ? "Welcome back" : "Create your BAM profile"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === "signup" && (
              <>
                <div className="relative">
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Display name"
                    className="glass-input w-full rounded-xl py-3 pl-4 pr-10 text-sm"
                  />
                  <User className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl glass-subcard px-3 py-2">
                  <Avatar name={name || "You"} theme={avatarTheme} size="sm" />
                  <div className="flex gap-1.5">
                    {AVATAR_THEME_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAvatarTheme(key)}
                        title={AVATAR_THEMES[key].label}
                        aria-label={AVATAR_THEMES[key].label}
                        className={cn(
                          "h-6 w-6 rounded-full transition-transform",
                          AVATAR_THEMES[key].className,
                          avatarTheme === key
                            ? "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface"
                            : "opacity-60 hover:opacity-100",
                        )}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="relative">
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="glass-input w-full rounded-xl py-3 pl-4 pr-10 text-sm"
              />
              <Mail className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
            </div>

            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="glass-input w-full rounded-xl py-3 pl-4 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink"
              >
                {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
                {error}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={loading || demoLoading}
              whileTap={{ scale: 0.98 }}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-active-bg py-3 text-sm font-semibold text-active-fg transition hover:opacity-90 disabled:opacity-60"
            >
              {loading ? "Please wait..." : tab === "login" ? "Login" : "Create account"}
            </motion.button>
          </form>

          <p className="mt-4 text-center text-xs text-ink-secondary">
            {tab === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setTab(tab === "login" ? "signup" : "login");
                setError(null);
              }}
              className="font-semibold text-ink hover:text-cyan-ink"
            >
              {tab === "login" ? "Signup" : "Login"}
            </button>
          </p>
        </motion.div>

        <motion.button
          type="button"
          onClick={handleDemoLogin}
          disabled={demoLoading || loading}
          whileTap={{ scale: 0.97 }}
          className="group flex w-full items-center justify-between rounded-2xl glass-panel border-[#38BDF8]/35 px-4 py-3 transition hover:border-[#38BDF8]/70 disabled:opacity-60"
        >
          <div className="flex items-center gap-3">
            <BamOrb size="xs" state="idle" />
            <div className="text-left">
              <div className="font-display text-xs font-bold text-ink">
                {demoLoading ? "Opening demo..." : "Try instant demo"}
              </div>
              <div className="text-[11px] text-ink-secondary">
                Enter as Maya Chen with live plans &amp; @bam
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-cyan-ink transition-transform group-hover:translate-x-0.5" />
        </motion.button>
      </div>

      <p className="relative z-10 mt-6 text-center text-[11px] leading-relaxed text-ink-muted">
        Location sharing is off by default, opt-in per event, and ends when the event ends.
      </p>
    </MobileShell>
  );
}
