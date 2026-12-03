import Link from "next/link";

export default function AppNotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-300/60 px-6 py-20 text-center dark:border-white/10">
      <p className="font-display text-6xl font-extrabold text-jade-600 dark:text-jade-300">404</p>
      <h2 className="mt-3 font-display text-xl font-extrabold text-ink-950 dark:text-white">Not found · پیدا نشد</h2>
      <p className="mt-2 max-w-md text-sm text-ink-500 dark:text-ink-400">
        This page does not exist, or you do not have access to it.
      </p>
      <Link href="/dashboard" className="mt-6 rounded-full bg-jade-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-jade-700">
        Back to dashboard · بازگشت به داشبورد
      </Link>
    </div>
  );
}
