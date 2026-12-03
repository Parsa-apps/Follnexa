"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, type LucideIcon } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { useI18n, useToast } from "./providers";
import { Button } from "./ui";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "sand";
type Size = "sm" | "md" | "lg";

export function ActionButton({
  endpoint,
  method = "POST",
  body,
  label,
  successMessage,
  variant = "secondary",
  size = "sm",
  confirmText,
  icon: Icon,
  disabled,
  className,
}: {
  endpoint: string;
  method?: "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  label: string;
  successMessage?: string;
  variant?: Variant;
  size?: Size;
  confirmText?: string;
  icon?: LucideIcon;
  disabled?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const { t } = useI18n();
  const [pending, setPending] = useState(false);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setPending(true);
    try {
      await apiFetch(endpoint, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      push(successMessage ?? t("common.save"), "success");
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      push(cause instanceof ApiClientError ? cause.message : t("error.generic"), "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button type="button" variant={variant} size={size} onClick={run} disabled={disabled || pending} className={className}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
      {label}
    </Button>
  );
}

export function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel?: string }) {
  const { push } = useToast();
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          push(copiedLabel ?? t("common.copied"), "success");
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          push(t("error.generic"), "error");
        }
      }}
    >
      {copied ? copiedLabel ?? t("common.copied") : label}
    </Button>
  );
}
