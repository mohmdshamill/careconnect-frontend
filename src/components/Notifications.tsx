import { Bell } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { dateTime } from "../lib/format";
import { useFetch } from "../lib/hooks";
import type { Notification } from "../lib/types";

export function Notifications() {
  const [open, setOpen] = useState(false);
  const { data = [], reload } = useFetch<Notification[]>("/notifications", 30000);
  const unread = data.filter((n) => !n.readAt).length;

  const toggle = async () => {
    setOpen(!open);
    if (open && unread) {
      await api("/notifications/read", { method: "POST" }).catch(() => {});
      reload();
    }
  };

  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && open && toggle()}>
      <button onClick={toggle} aria-expanded={open} aria-label={`Notifications, ${unread} unread`} className="relative grid size-10 place-items-center rounded-full hover:bg-pine-100">
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 grid min-w-4.5 place-items-center rounded-full bg-marigold px-1 text-[11px] font-bold">{unread}</span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-auto rounded-2xl border border-line bg-white p-2 shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96"
          >
            {data.length === 0 && <p className="p-6 text-center text-sm text-muted">No notifications yet.</p>}
            {data.map((n) => (
              <Link key={n.id} to={n.link ?? "#"} onClick={toggle} className={`block rounded-xl p-3 hover:bg-pine-50 ${n.readAt ? "" : "bg-marigold-soft/60"}`}>
                <p className="text-sm font-bold">{n.title}</p>
                <p className="text-sm text-muted">{n.body}</p>
                <p className="mt-1 text-xs text-muted">{dateTime(n.createdAt)}</p>
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
