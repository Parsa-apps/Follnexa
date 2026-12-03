"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, LockKeyhole, Mail } from "lucide-react";
import { useI18n } from "./providers";
import { Alert, Button, Field, Input } from "./ui";
import { ApiClientError, apiFetch } from "@/lib/client-api";

function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" className="w-full" disabled={pending} size="lg">
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

export function LoginForm({ next = "/dashboard" }: { next?: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push(next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : t("error.generic"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{t("auth.loginTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500 dark:text-ink-400">{t("auth.loginSubtitle")}</p>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={t("auth.email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" dir="ltr" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
      </Field>
      <Field label={t("auth.password")} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="focus-ring rounded text-xs font-semibold text-jade-700 hover:underline dark:text-jade-300">
          {t("auth.forgot")}
        </Link>
      </div>
      <SubmitButton pending={pending}>{t("nav.signin")}</SubmitButton>
      <p className="text-center text-xs text-ink-500 dark:text-ink-400">
        {t("auth.noAccount")}{" "}
        <Link href="/register" className="font-bold text-jade-700 hover:underline dark:text-jade-300">
          {t("nav.register")}
        </Link>
      </p>
      {locale === "en" && (
        <p className="rounded-2xl bg-ink-950/[0.03] px-4 py-3 text-center text-[0.68rem] leading-5 text-ink-400 dark:bg-white/[0.04]">
          Demo accounts are seeded locally. Admin: admin@follnexa.app · Member: sara@follnexa.app · Password is documented in README.
        </p>
      )}
    </form>
  );
}

export function RegisterForm({ referral = "" }: { referral?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", referralCode: referral });
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setDetails({});
    setPending(true);
    try {
      const result = await apiFetch<{ verification?: { developmentLink?: string } }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          referralCode: form.referralCode.trim() || undefined,
        }),
      });
      setDone(true);
      if (result.verification?.developmentLink) setDevLink(result.verification.developmentLink);
      else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (cause) {
      if (cause instanceof ApiClientError) {
        setError(cause.message);
        setDetails(cause.details ?? {});
      } else setError(t("error.generic"));
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">
          {t("auth.verifyTitle")}
        </h1>
        <p className="text-sm leading-7 text-ink-500 dark:text-ink-400">{t("auth.verifySubtitle")}</p>
        {devLink && (
          <Alert tone="info">
            <p className="mb-2 font-semibold">Development email outbox</p>
            <Link href={devLink} className="break-all text-xs font-bold text-jade-700 underline dark:text-jade-300">
              {devLink}
            </Link>
          </Alert>
        )}
        <Link href="/dashboard" className="inline-flex h-11 w-full items-center justify-center rounded-full bg-jade-600 text-sm font-semibold text-white hover:bg-jade-700">
          {t("nav.dashboard")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{t("auth.registerTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500 dark:text-ink-400">{t("auth.registerSubtitle")}</p>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={t("auth.name")} htmlFor="name" error={details.name}>
        <Input id="name" autoComplete="name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Sara Ahmadi" />
      </Field>
      <Field label={t("auth.email")} htmlFor="email" error={details.email}>
        <Input id="email" type="email" autoComplete="email" dir="ltr" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" />
      </Field>
      <Field label={t("auth.password")} htmlFor="password" hint="8+ characters, one letter and one number." error={details.password}>
        <Input id="password" type="password" autoComplete="new-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="••••••••" />
      </Field>
      <Field label={t("auth.referralCode")} htmlFor="referral" optional={t("common.optional")} error={details.referralCode}>
        <Input id="referral" dir="ltr" value={form.referralCode} onChange={(event) => setForm({ ...form, referralCode: event.target.value.toUpperCase() })} placeholder="SARA2026" />
      </Field>
      <SubmitButton pending={pending}>{t("nav.register")}</SubmitButton>
      <p className="text-center text-xs text-ink-500 dark:text-ink-400">
        {t("auth.hasAccount")}{" "}
        <Link href="/login" className="font-bold text-jade-700 hover:underline dark:text-jade-300">
          {t("nav.signin")}
        </Link>
      </p>
      <p className="text-center text-[0.65rem] leading-5 text-ink-400">
        By creating an account you agree to use Follnexa only for legitimate services. Fake engagement and platform-circumvention requests are prohibited.
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await apiFetch<{ developmentLink?: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(true);
      if (result.developmentLink) setDevLink(result.developmentLink);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : t("error.generic"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <header className="mb-7">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300">
          <LockKeyhole className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{t("auth.forgotTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500 dark:text-ink-400">{t("auth.forgotSubtitle")}</p>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      {sent && (
        <Alert tone="success">
          If an account exists for this email, a reset link has been prepared.
          {devLink && (
            <div className="mt-2">
              <span className="font-semibold">Development reset link:</span>{" "}
              <Link href={devLink} className="break-all text-xs font-bold underline">{devLink}</Link>
            </div>
          )}
        </Alert>
      )}
      <Field label={t("auth.email")} htmlFor="email">
        <Input id="email" type="email" dir="ltr" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <SubmitButton pending={pending}>{t("common.submit")}</SubmitButton>
      <p className="text-center text-xs">
        <Link href="/login" className="font-bold text-jade-700 hover:underline dark:text-jade-300">
          {t("common.back")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      window.setTimeout(() => router.push("/login"), 1500);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : t("error.generic"));
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <Alert tone="success">
        Password updated. Redirecting to sign in…
        <Link href="/login" className="ms-1 font-bold underline">Open sign in</Link>
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <header className="mb-7">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{t("auth.resetTitle")}</h1>
        <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">Choose a strong password. All other sessions will be signed out.</p>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={t("auth.newPassword")} htmlFor="password">
        <Input id="password" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      </Field>
      <Field label={t("common.password")} htmlFor="confirm">
        <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} />
      </Field>
      <SubmitButton pending={pending}>{t("common.save")}</SubmitButton>
    </form>
  );
}

export function VerifyEmailPanel({ token }: { token: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<"pending" | "success" | "error">("pending");
  const [message, setMessage] = useState("");
  const [referral, setReferral] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    apiFetch<{ referral?: { status: string; rewards?: { referrer: number; referred: number } } | null }>("/api/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    })
      .then((result) => {
        setState("success");
        if (result.referral?.status === "rewarded") setReferral("Referral rewards were released.");
        else if (result.referral?.status === "flagged") setReferral("The referral was flagged for manual review.");
      })
      .catch((cause) => {
        setState("error");
        setMessage(cause instanceof ApiClientError ? cause.message : t("error.generic"));
      });
  }, [token, t]);

  return (
    <div className="space-y-5 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300">
        {state === "pending" ? <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" /> : <Mail className="h-7 w-7" aria-hidden="true" />}
      </span>
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-950 dark:text-white">{t("auth.verifyTitle")}</h1>
      {state === "pending" && <p className="text-sm text-ink-500 dark:text-ink-400">{t("common.loading")}</p>}
      {state === "success" && (
        <>
          <Alert tone="success">Your email is verified. Referral rewards are now available.</Alert>
          {referral && <p className="text-xs text-ink-500">{referral}</p>}
          <Link href="/dashboard" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-jade-600 text-sm font-semibold text-white hover:bg-jade-700">
            {t("nav.dashboard")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      )}
      {state === "error" && (
        <>
          <Alert tone="error">{message}</Alert>
          <Link href="/dashboard" className="text-sm font-bold text-jade-700 underline dark:text-jade-300">Go to dashboard</Link>
        </>
      )}
    </div>
  );
}
