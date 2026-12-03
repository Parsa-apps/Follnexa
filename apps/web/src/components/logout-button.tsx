"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { useI18n } from "./providers";
import { buttonStyles } from "./ui";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
          router.push("/login");
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className={buttonStyles({ variant: "ghost", size: "sm", className: compact ? "w-full justify-start" : "" })}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {t("nav.signout")}
    </button>
  );
}
