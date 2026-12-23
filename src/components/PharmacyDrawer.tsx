import { Clock, MapPin, Navigation, Phone, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { dateTime, money, niceTime } from "../lib/format";
import { useFetch } from "../lib/hooks";
import type { MyPharmacy, Pharmacy, StockStatus } from "../lib/types";
import { Alert, Badge, Spinner } from "./ui";

type Detail = Pharmacy & { stock: MyPharmacy["stock"] };
const FILTERS: { key: "ALL" | StockStatus; text: string }[] = [
  { key: "ALL", text: "All" },
  { key: "IN_STOCK", text: "In stock" },
  { key: "LOW_STOCK", text: "Low stock" },
  { key: "OUT_OF_STOCK", text: "Out of stock" },
];

export function PharmacyDrawer({ pharmacy, position, onClose }: { pharmacy: Pharmacy | null; position?: { lat: number; lng: number } | null; onClose: () => void }) {
  useEffect(() => {
    if (!pharmacy) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [pharmacy, onClose]);

  return (
    <AnimatePresence>
      {pharmacy && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-pine-900/50 backdrop-blur-sm" />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`${pharmacy.name} stock`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28 }}
            className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
          >
            <Content pharmacy={pharmacy} position={position} onClose={onClose} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function Content({ pharmacy, position, onClose }: { pharmacy: Pharmacy; position?: { lat: number; lng: number } | null; onClose: () => void }) {
  const coords = position ? `?lat=${position.lat}&lng=${position.lng}` : "";
  const { data, loading, error } = useFetch<Detail>(`/pharmacies/${pharmacy.id}${coords}`);
  const p = data ?? pharmacy;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"ALL" | StockStatus>("ALL");

  const stock = data?.stock ?? [];
  const counts = useMemo(() => ({
    IN_STOCK: stock.filter((s) => s.status === "IN_STOCK").length,
    LOW_STOCK: stock.filter((s) => s.status === "LOW_STOCK").length,
    OUT_OF_STOCK: stock.filter((s) => s.status === "OUT_OF_STOCK").length,
  }), [stock]);
  const rows = stock.filter(
    (s) =>
      (filter === "ALL" || s.status === filter) &&
      `${s.medicine.name} ${s.medicine.genericName}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <div className="bg-linear-to-br from-pine-800 to-pine-900 p-6 text-white">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-marigold uppercase">Verified pharmacy</p>
            <h2 className="mt-1 text-2xl">{p.name}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"><X className="size-5" /></button>
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-pine-100">
          <li className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />{p.address}, {p.city}{p.distanceKm != null && <b className="text-white"> ({p.distanceKm} km)</b>}</li>
          <li className="flex items-center gap-2">
            <Clock className="size-4 shrink-0" aria-hidden />
            {p.openTime === p.closeTime ? "Open 24 hours" : `${niceTime(p.openTime)} to ${niceTime(p.closeTime)}`}
            <b className={p.isOpen ? "text-marigold" : "text-coral-soft"}>{p.isOpen ? "Open now" : "Closed"}</b>
          </li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={`tel:${p.phone}`} className="inline-flex items-center gap-2 rounded-xl bg-marigold px-4 py-2 text-sm font-bold text-ink"><Phone className="size-4" aria-hidden />Call {p.phone}</a>
          {p.latitude != null && (
            <a href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=17/${p.latitude}/${p.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25"><Navigation className="size-4" aria-hidden />Directions</a>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading && <Spinner />}
        {error && <Alert>{error}</Alert>}
        {data && (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              {([["IN_STOCK", "In stock", "bg-pine-100 text-pine-900"], ["LOW_STOCK", "Low stock", "bg-marigold-soft text-[#7a5105]"], ["OUT_OF_STOCK", "Out of stock", "bg-coral-soft text-coral"]] as const).map(([k, t, c]) => (
                <div key={k} className={`rounded-2xl p-3 ${c}`}>
                  <b className="block font-display text-2xl tabular-nums">{counts[k]}</b>
                  <span className="text-xs font-semibold">{t}</span>
                </div>
              ))}
            </div>

            <label className="mt-5 flex items-center gap-2.5 rounded-xl border border-line px-3.5 focus-within:border-pine-600 focus-within:ring-4 focus-within:ring-pine-100">
              <Search className="size-4.5 text-muted" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this pharmacy's medicines" aria-label="Search medicines in this pharmacy" className="w-full py-2.5 text-[15px] outline-none" />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${filter === f.key ? "bg-pine-800 text-white" : "bg-pine-50 text-muted hover:text-ink"}`}>{f.text}</button>
              ))}
            </div>

            {stock.length === 0 ? (
              <p className="mt-8 text-center text-muted">This pharmacy has not reported any stock yet. Call to ask.</p>
            ) : rows.length === 0 ? (
              <p className="mt-8 text-center text-muted">No medicine matches.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
                {rows.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-bold">{s.medicine.name} <span className="font-medium text-muted">{s.medicine.strength}</span></p>
                      <p className="text-sm text-muted">{[s.medicine.genericName, s.medicine.form].filter(Boolean).join(" · ")}</p>
                      <p className="mt-0.5 text-xs text-muted">Reported {dateTime(s.updatedAt)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge status={s.status} />
                      <p className="mt-1.5 font-display text-lg font-bold">{s.price != null ? money(s.price) : <span className="text-sm font-medium text-muted">Price on call</span>}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-muted">Stock is reported by the pharmacy and can change. Please call to confirm before you travel.</p>
          </>
        )}
      </div>
    </>
  );
}
