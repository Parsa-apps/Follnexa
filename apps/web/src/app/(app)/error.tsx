"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[page] render error", error.digest ?? error.message);
  }, [error]);
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50/60 px-6 py-16 text-center dark:border-rose-400/20 dark:bg-rose-400/10">
      <AlertTriangle className="h-10 w-10 text-rose-500" aria-hidden="true" />
      <h2 className="mt-4 font-display text-xl font-extrabold text-ink-950 dark:text-white">
        Something went wrong · خطایی رخ داد
      </h2>
      <p className="mt-2 max-w-md text-sm text-ink-600 dark:text-ink-300">
        The page could not be rendered. The error was logged without any private data.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-full bg-jade-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-jade-700"
      >
        Try again · تلاش دوباره
      </button>
    </div>
  );
}
