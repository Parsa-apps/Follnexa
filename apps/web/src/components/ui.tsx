import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "sand";
  size?: "sm" | "md" | "lg";
  className?: string;
} = {}): string {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 focus-ring disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";
  const variants = {
    primary:
      "bg-jade-600 text-white shadow-soft hover:bg-jade-700 active:bg-jade-800 dark:bg-jade-500 dark:text-ink-950 dark:hover:bg-jade-400",
    secondary:
      "border border-ink-200 bg-white/70 text-ink-800 hover:border-ink-300 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-ink-100 dark:hover:bg-white/10",
    ghost: "text-ink-600 hover:bg-ink-950/5 dark:text-ink-300 dark:hover:bg-white/10",
    danger: "bg-rose-600 text-white shadow-soft hover:bg-rose-700",
    sand: "bg-sand-300 text-ink-900 shadow-soft hover:bg-sand-400",
  };
  const sizes = { sm: "h-9 px-3.5 text-xs", md: "h-11 px-5 text-sm", lg: "h-13 px-7 text-base" };
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "sand";
  size?: "sm" | "md" | "lg";
}) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

export function Card({
  as: Tag = "div",
  className,
  children,
  interactive = false,
}: {
  as?: "div" | "article" | "section" | "li";
  className?: string;
  children: ReactNode;
  interactive?: boolean;
}) {
  return (
    <Tag
      className={cn(
        "rounded-3xl border border-ink-950/[0.06] bg-white/85 shadow-soft backdrop-blur-sm dark:border-white/[0.07] dark:bg-ink-900/70",
        interactive && "transition duration-300 hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "jade" | "sand" | "rose" | "blue" | "violet";
  className?: string;
}) {
  const tones = {
    neutral: "bg-ink-950/[0.05] text-ink-600 dark:bg-white/10 dark:text-ink-200",
    jade: "bg-jade-100 text-jade-800 dark:bg-jade-500/15 dark:text-jade-200",
    sand: "bg-sand-100 text-sand-800 dark:bg-sand-400/15 dark:text-sand-200",
    rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200",
    blue: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
    violet: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, "neutral" | "jade" | "sand" | "rose" | "blue" | "violet"> = {
  pending: "sand",
  in_progress: "blue",
  delivered: "violet",
  completed: "jade",
  cancelled: "neutral",
  disputed: "rose",
  open: "jade",
  active: "jade",
  paused: "sand",
  removed: "neutral",
  draft: "neutral",
  scheduled: "blue",
  published: "jade",
  archived: "neutral",
  rewarded: "jade",
  flagged: "sand",
  void: "neutral",
  suspended: "rose",
  accepted: "jade",
  rejected: "rose",
  withdrawn: "neutral",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "neutral"}>{label ?? status.replace(/_/g, " ")}</Badge>;
}

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = { xs: "h-7 w-7 text-[0.6rem]", sm: "h-9 w-9 text-xs", md: "h-11 w-11 text-sm", lg: "h-16 w-16 text-lg", xl: "h-24 w-24 text-2xl" };
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-jade-500 to-ink-800 font-bold text-white ring-2 ring-white/60 dark:ring-white/10",
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        letters
      )}
    </span>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  optional,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  optional?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-ink-800 dark:text-ink-100">
          {label}
        </label>
        {optional && <span className="text-[0.68rem] text-ink-400 dark:text-ink-400">{optional}</span>}
      </div>
      {children}
      {hint && !error && <p className="text-xs text-ink-500 dark:text-ink-400">{hint}</p>}
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-300" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const inputBase =
  "w-full rounded-2xl border border-ink-200 bg-white/80 px-4 py-2.5 text-sm text-ink-900 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-jade-500 focus:ring-4 focus:ring-jade-500/10 disabled:opacity-60 dark:border-white/10 dark:bg-ink-950/50 dark:text-white dark:placeholder:text-ink-500";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputBase, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputBase, "min-h-28 resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputBase, "appearance-none pe-10", className)} {...props}>
      {children}
    </select>
  );
}

export function Alert({
  children,
  tone = "info",
  className,
}: {
  children: ReactNode;
  tone?: "info" | "success" | "error";
  className?: string;
}) {
  const tones = {
    info: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-100",
    success: "border-jade-200 bg-jade-50 text-jade-900 dark:border-jade-400/20 dark:bg-jade-400/10 dark:text-jade-100",
    error: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-100",
  };
  return <div className={cn("rounded-2xl border px-4 py-3 text-sm", tones[tone], className)}>{children}</div>;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-300/60 bg-white/40 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.02]">
      {icon && <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300">{icon}</div>}
      <p className="text-base font-bold text-ink-800 dark:text-ink-100">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-ink-500 dark:text-ink-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "jade",
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: "jade" | "sand" | "blue" | "violet" | "rose";
}) {
  const tones = {
    jade: "from-jade-500/15 to-jade-500/0 text-jade-700 dark:text-jade-300",
    sand: "from-sand-400/20 to-sand-400/0 text-sand-700 dark:text-sand-300",
    blue: "from-sky-500/15 to-sky-500/0 text-sky-700 dark:text-sky-300",
    violet: "from-violet-500/15 to-violet-500/0 text-violet-700 dark:text-violet-300",
    rose: "from-rose-500/15 to-rose-500/0 text-rose-700 dark:text-rose-300",
  };
  return (
    <Card className={cn("relative overflow-hidden bg-gradient-to-br p-5", tones[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-ink-950 dark:text-white">{value}</p>
          {hint && <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">{hint}</p>}
        </div>
        {icon && <div className="rounded-2xl bg-white/70 p-2.5 shadow-sm dark:bg-white/10">{icon}</div>}
      </div>
    </Card>
  );
}

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-extrabold tracking-tight text-ink-950 dark:text-white">{title}</h2>
        {description && <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stars({ rating, count, label }: { rating: number; count?: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sand-700 dark:text-sand-300" aria-label={label}>
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
      </svg>
      {rating > 0 ? rating.toFixed(1) : "—"}
      {typeof count === "number" && <span className="font-normal text-ink-400">({count})</span>}
    </span>
  );
}

export function Progress({ value, tone = "jade" }: { value: number; tone?: "jade" | "sand" | "rose" }) {
  const tones = { jade: "bg-jade-500", sand: "bg-sand-400", rose: "bg-rose-500" };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-ink-950/[0.06] dark:bg-white/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-500", tones[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-ink-950/[0.06] dark:bg-white/[0.08]", className)} />;
}
