import { motion } from "motion/react";
import type { ReactNode } from "react";

/** The queue token a patient would otherwise collect at the hospital counter. */
export function TokenSlip({
  number,
  title,
  subtitle,
  footer,
  className = "",
}: {
  number: number;
  title: string;
  subtitle: string;
  footer: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="slip-top px-6 pt-5 pb-4 text-center">
        <p className="font-display text-lg leading-tight font-bold">{title}</p>
        <p className="text-sm text-muted">{subtitle}</p>
        <p className="mt-3 text-sm font-semibold text-muted">Token number</p>
        <motion.p
          key={number}
          initial={{ scale: 1.35, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="font-display text-7xl leading-none font-extrabold text-pine-800 tabular-nums"
        >
          {String(number).padStart(2, "0")}
        </motion.p>
      </div>
      <div className="slip-bottom text-sm">
        <div className="mx-4 border-t-2 border-dashed border-line" />
        <div className="px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}
