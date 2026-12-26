"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { RoleSelector } from "@/src/components/auth/RoleSelector";
import {
  getLoginAccount,
  getLoginToken,
  login,
} from "@/src/features/auth/api";
import type { AuthRole } from "@/src/features/auth/types";
import { saveAuth } from "@/src/lib/authStorage";
import { applyThemeToDocument, getStoredTheme, type PayDeskTheme } from "@/src/lib/theme";

type LoginThemeStyles = {
  screen: string;
  card: string;
  logoShadow: string;
  title: string;
  subtitle: string;
  label: string;
  input: string;
  icon: string;
  checkbox: string;
  checkboxChecked: string;
  checkboxFocus: string;
  helper: string;
  footer: string;
  footerLink: string;
  error: string;
};

const themeStyles: Record<PayDeskTheme, LoginThemeStyles> = {
  light: {
    screen:
      "bg-background",
    card: "border border-slate-200/70 bg-white shadow-lg",
    logoShadow: "drop-shadow-[0_14px_26px_rgba(79,70,229,0.16)]",
    title: "text-slate-950",
    subtitle: "text-slate-500",
    label: "text-slate-600",
    input:
      "border-slate-200 bg-white text-slate-950 placeholder:text-slate-500 focus:border-accent focus:ring-accent/20",
    icon: "text-slate-400",
    checkbox: "border-slate-300 bg-white",
    checkboxChecked: "border-accent bg-action",
    checkboxFocus: "peer-focus-visible:ring-accent/35",
    helper: "text-slate-600",
    footer: "text-slate-500",
    footerLink: "text-slate-500 hover:text-accent",
    error: "border-red-200 bg-red-50 text-red-700",
  },
  dark: {
    screen:
      "bg-background",
    card: "border border-indigo-200/10 bg-raised shadow-lg",
    logoShadow: "drop-shadow-[0_14px_30px_rgba(0,105,88,0.24)]",
    title: "text-foreground",
    subtitle: "text-slate-400",
    label: "text-slate-400",
    input:
      "border-indigo-200/10 bg-night text-[#f3f1ff] placeholder:text-slate-400 focus:border-accent focus:ring-accent/20",
    icon: "text-slate-500",
    checkbox:
      "border-indigo-200/20 bg-night",
    checkboxChecked:
      "border-accent bg-action shadow-[0_0_16px_rgba(0,105,88,0.28)]",
    checkboxFocus: "peer-focus-visible:ring-[#9b8cff]/35",
    helper: "text-slate-300",
    footer: "text-slate-400",
    footerLink: "text-slate-500 hover:text-accent",
    error: "border-red-400/20 bg-red-950/30 text-red-200",
  },
};

function getReadableError(error: unknown) {
  if (error instanceof Error) {
    return error.message.length > 180
      ? "Sign in failed. Please check your details and try again."
      : error.message;
  }

  return "Sign in failed. Please check your details and try again.";
}

export function LoginForm() {
  const router = useRouter();
  const [theme, setTheme] = useState<PayDeskTheme>("light");
  const [role, setRole] = useState<AuthRole>("owner");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const styles = themeStyles[theme];

  useEffect(() => {
    queueMicrotask(() => {
      const storedTheme = getStoredTheme();
      setTheme(storedTheme);
      applyThemeToDocument(storedTheme);
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await login(role, {
        email: email.trim(),
        password,
      });
      const token = getLoginToken(response);

      if (!token) {
        throw new Error("Sign in succeeded, but no access token was returned.");
      }

      saveAuth(token, getLoginAccount(response, role), remember);
      router.replace("/store-select");
    } catch (loginError) {
      setError(getReadableError(loginError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main
      className={`relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-5 py-8 ${styles.screen}`}
      data-paydesk-theme={theme}
    >
      <section
        className="relative z-10 w-full max-w-[452px]"
        aria-labelledby="login-title"
      >
        <div className={`rounded-xl px-6 py-6 sm:px-9 ${styles.card}`}>
          <div className="flex flex-wrap items-center gap-3">
            <Image
              src="/paydesk-logo-transparent.png"
              alt="PayDesk"
              width={120}
              height={120}
              priority
              className={`h-auto w-10 ${styles.logoShadow}`}
            />
            <h1
              id="login-title"
              className={`text-2xl font-semibold leading-tight tracking-normal ${styles.title}`}
            >
              Back Office Login
            </h1>
            <p className={`text-sm leading-5 ${styles.subtitle}`}>
              Manage your stores, products, inventory, employees, permissions,
              and reports.
            </p>
          </div>

          <form
            className="mt-5 space-y-4"
            onSubmit={handleSubmit}
          >
            <div>
              <label className={`text-sm font-semibold ${styles.label}`}>
                Account Role
              </label>
              <div className="mt-2">
                <RoleSelector value={role} onChange={setRole} theme={theme} />
              </div>
            </div>

            <label className="relative block">
              <Mail
                className={`pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 ${styles.icon}`}
                aria-hidden="true"
              />
              <input
                aria-label="Email address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email address"
                className={`h-11 w-full rounded-[8px] border pl-12 pr-4 text-base font-medium outline-none transition focus:ring-4 ${styles.input}`}
              />
            </label>

            <label className="relative block">
              <Lock
                className={`pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 ${styles.icon}`}
                aria-hidden="true"
              />
              <input
                aria-label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                className={`h-11 w-full rounded-[8px] border px-12 text-base font-medium outline-none transition focus:ring-4 ${styles.input}`}
              />
              <button
                type="button"
                className={`absolute right-4 top-1/2 -translate-y-1/2 ${styles.icon}`}
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-5" aria-hidden="true" />
                ) : (
                  <Eye className="size-5" aria-hidden="true" />
                )}
              </button>
            </label>

            <div className="flex items-center justify-between gap-4">
              <label className={`flex cursor-pointer items-center gap-2 text-sm font-semibold ${styles.label}`}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="peer sr-only"
                />
                <span
                  className={`grid size-5 place-items-center rounded-[5px] border transition duration-200 peer-focus-visible:ring-4 ${
                    remember
                      ? styles.checkboxChecked
                      : styles.checkbox
                  } ${styles.checkboxFocus}`}
                  aria-hidden="true"
                >
                  <motion.span
                    initial={false}
                    animate={{
                      opacity: remember ? 1 : 0,
                      scale: remember ? 1 : 0.72,
                    }}
                  >
                    <Check className="size-3.5 text-white" strokeWidth={3} />
                  </motion.span>
                </span>
                Remember device
              </label>
              <a
                aria-disabled="true"
                className="text-sm text-[var(--secondary)]"
              >
                Forgot password?
              </a>
            </div>

            {error ? (
              <div role="alert" className={`rounded-[8px] border px-4 py-3 text-sm font-medium ${styles.error}`}>
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[7px] bg-action px-4 text-sm font-bold text-white transition hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
              {isLoading ? "Signing In" : "Sign In"}
            </button>

            <p className={`text-center text-sm font-semibold leading-5 ${styles.helper}`}>
              Your dashboard will adjust based on your permissions.
            </p>
          </form>
        </div>

        <div className={`mt-5 text-center ${styles.footer}`}>
          <p className="flex items-center justify-center gap-2 text-sm font-semibold">
            <Building2 className="size-4" aria-hidden="true" />
            Cashier access is available in the PayDesk POS app.
          </p>
          <nav className="mt-4 flex items-center justify-center gap-8 text-xs font-semibold">
            <a className={styles.footerLink} aria-disabled="true">
              Privacy Policy
            </a>
            <a className={styles.footerLink} aria-disabled="true">
              Terms
            </a>
            <a className={styles.footerLink} aria-disabled="true">
              Help Center
            </a>
          </nav>
          <p className="mt-3 text-xs font-semibold">
            © 2026 PayDesk. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
