import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import { label } from "../lib/format";

export const buttonClass = (variant: "primary" | "secondary" | "ghost" | "danger" | "accent" = "primary", size: "sm" | "md" = "md") =>
  [
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:opacity-50",
    size === "sm" ? "px-3 py-1.5 text-sm" : "px-5 py-2.75 text-[15px]",
    {
      primary: "bg-pine-800 text-white hover:bg-pine-700",
      accent: "bg-marigold text-ink hover:brightness-105",
      secondary: "border border-line bg-white hover:border-pine-500 hover:bg-pine-50",
      ghost: "text-pine-800 hover:bg-pine-100",
      danger: "border border-coral/30 text-coral hover:bg-coral-soft",
    }[variant],
  ].join(" ");

export function Button({
  variant,
  size,
  busy,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Parameters<typeof buttonClass>[0]; size?: "sm" | "md"; busy?: boolean }) {
  return (
    <button type="button" {...props} disabled={busy || props.disabled} className={`${buttonClass(variant, size)} ${className}`}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Field({ label: text, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold">{text}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = { error: "bg-coral-soft text-coral", success: "bg-pine-100 text-pine-900", info: "bg-marigold-soft text-ink" };
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ${styles[tone]}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </motion.div>
  );
}

export function Badge({ status }: { status: string }) {
  const good = ["CONFIRMED", "VERIFIED", "IN_STOCK", "ACCEPTED", "COMPLETED", "PAID", "OPEN"];
  const warn = ["PENDING", "PENDING_PAYMENT", "LOW_STOCK", "REQUESTED", "ON_THE_WAY", "IN_PROGRESS", "IN_CONSULTATION"];
  const tone = good.includes(status)
    ? "bg-pine-100 text-pine-900"
    : warn.includes(status)
      ? "bg-marigold-soft text-[#7a5105]"
      : "bg-coral-soft text-coral";
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${tone}`}>{label(status)}</span>;
}

export const Spinner = ({ text = "Loading" }: { text?: string }) => (
  <div className="flex items-center justify-center gap-2.5 py-16 text-muted" role="status">
    <Loader2 className="size-5 animate-spin" aria-hidden />
    {text}
  </div>
);

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-pine-50 text-pine-700">{icon}</div>
      <h3 className="text-lg">{title}</h3>
      {children && <div className="mt-1.5 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

export function PageHeader({ title, children, image }: { title: string; children: ReactNode; image?: string }) {
  return (
    <header className="bg-pine-50">
      <div className="shell flex items-center justify-between gap-8 py-9 sm:py-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-2.5 text-muted">{children}</p>
        </div>
        {image && <img src={image} alt="" className="hidden h-32 w-56 shrink-0 rounded-2xl object-cover md:block" />}
      </div>
    </header>
  );
}

/** Form state with pending and error handling around an async submit. */
export function useSubmit(action: (form: FormData, element: HTMLFormElement) => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const element = e.currentTarget;
    setBusy(true);
    setError("");
    setDone(false);
    try {
      await action(new FormData(element), element);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { onSubmit, busy, error, done };
}
