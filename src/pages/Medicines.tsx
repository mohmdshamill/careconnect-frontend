import { Clock, LocateFixed, Navigation, Phone, Pill, Search } from "lucide-react";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { PharmacyDrawer } from "../components/PharmacyDrawer";
import { Map, type Point } from "../components/Map";
import { Alert, Badge, Button, Empty, PageHeader, Spinner } from "../components/ui";
import { dateTime, money, niceTime } from "../lib/format";
import { useFetch, useGeolocation } from "../lib/hooks";
import { images } from "../lib/images";
import type { Medicine, Pharmacy, StockResult } from "../lib/types";

export function Medicines() {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [open, setOpen] = useState<Pharmacy | null>(null);
  const [submitted, setSubmitted] = useState({ q: "", city: "" });
  const { position, status, locate, place } = useGeolocation();

  const params = new URLSearchParams({
    ...(submitted.q ? { q: submitted.q } : {}),
    ...(submitted.city ? { city: submitted.city } : {}),
    ...(position ? { lat: String(position.lat), lng: String(position.lng) } : {}),
  });
  const search = useFetch<StockResult[]>(submitted.q ? `/medicines/search?${params}` : null);
  const nearby = useFetch<Pharmacy[]>(submitted.q ? null : `/pharmacies?${params}`);
  const { data: suggestions = [] } = useFetch<Medicine[]>(q.trim().length >= 2 ? `/medicines/suggest?q=${encodeURIComponent(q.trim())}` : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted({ q: q.trim(), city: city.trim() });
  };

  const rows: { key: string; pharmacy: Pharmacy; stock?: StockResult }[] = submitted.q
    ? (search.data ?? []).map((s) => ({ key: s.id, pharmacy: s.pharmacy, stock: s }))
    : (nearby.data ?? []).map((p) => ({ key: p.id, pharmacy: p }));
  const loading = submitted.q ? search.loading : nearby.loading;
  const error = submitted.q ? search.error : nearby.error;

  const points: Point[] = [
    ...new globalThis.Map(
      rows
        .filter((r) => r.pharmacy.latitude != null && r.pharmacy.longitude != null)
        .map((r) => [r.pharmacy.id, { id: r.pharmacy.id, lat: r.pharmacy.latitude!, lng: r.pharmacy.longitude!, title: r.pharmacy.name, detail: r.pharmacy.phone }]),
    ).values(),
    ...(position ? [{ id: "me", ...position, title: "You are here", me: true }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Pharmacy finder"
        title="Find your medicine, fast"
        image={images.medicinesHero}
        actions={
          <form onSubmit={submit} className="glass grid gap-2 sm:grid-cols-[2fr_1fr_auto_auto]">
          <input value={q} onChange={(e) => setQ(e.target.value)} list="medicine-names" minLength={2} placeholder="Medicine name" aria-label="Medicine name" className="field" />
          <datalist id="medicine-names">
            {suggestions.map((m) => <option key={m.id} value={m.name}>{m.strength} {m.form}</option>)}
          </datalist>
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" aria-label="City" className="field" />
          <Button variant="secondary" onClick={locate}><LocateFixed className="size-4" /> {position ? "Location on" : "Near me"}</Button>
          <Button type="submit"><Search className="size-4" /> Search</Button>
          </form>
        }
      >
        Search by brand or generic name. Stock is reported by each pharmacy, so call to confirm before you travel.
      </PageHeader>
      <div className="shell py-10">
        {status && <p className="mb-4 text-sm text-muted" role="status">{status}</p>}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_26rem]">
          <section>
            <h2 className="mb-4 text-xl">{submitted.q ? `Pharmacies reporting "${submitted.q}"` : position ? "Pharmacies near you" : "Verified pharmacies"}</h2>
            {error && <Alert>{error}</Alert>}
            {loading && <Spinner />}
            {!loading && !error && rows.length === 0 && (
              <Empty icon={<Pill />} title={submitted.q ? "No pharmacy has reported this medicine" : "No pharmacies listed yet"}>
                {submitted.q && "Try the generic name, or remove the city."}
              </Empty>
            )}
            <ul className="space-y-3">
              {rows.map(({ key, pharmacy: p, stock }, i) => (
                <motion.li key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.04 }} className="panel panel-lift">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg"><button onClick={() => setOpen(p)} className="text-left hover:text-pine-700 hover:underline">{p.name}</button></h3>
                      <p className="text-sm text-muted">{p.address}, {p.city}{p.distanceKm != null && <b className="text-ink"> ({p.distanceKm} km)</b>}</p>
                    </div>
                    {stock && <Badge status={stock.status} />}
                  </div>
                  {stock && (
                    <p className="mt-2 text-sm">
                      <b>{stock.medicine.name} {stock.medicine.strength}</b> {stock.medicine.form}
                      {stock.price != null && <>, {money(stock.price)}</>}
                      <span className="block text-xs text-muted">Reported {dateTime(stock.reportedAt)}</span>
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-4 text-muted" aria-hidden />
                      {p.openTime === p.closeTime ? "Open 24 hours" : `${niceTime(p.openTime)} to ${niceTime(p.closeTime)}`}
                      <b className={p.isOpen ? "text-pine-700" : "text-coral"}>{p.isOpen ? "Open now" : "Closed"}</b>
                    </span>
                    <button onClick={() => setOpen(p)} className="flex items-center gap-1.5 rounded-lg bg-pine-800 px-3 py-1.5 font-bold text-white hover:bg-pine-700"><Pill className="size-4" aria-hidden />View all medicines</button>
                    <a href={`tel:${p.phone}`} className="flex items-center gap-1.5 font-bold text-pine-700"><Phone className="size-4" aria-hidden />{p.phone}</a>
                    {p.latitude != null && (
                      <a href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=17/${p.latitude}/${p.longitude}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-bold text-pine-700">
                        <Navigation className="size-4" aria-hidden />Open map
                      </a>
                    )}
                  </div>
                </motion.li>
              ))}
            </ul>
          </section>
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <Map points={points} onPick={place} onLocate={locate} className="h-72 lg:h-[30rem]" />
            <p className="mt-1.5 text-xs text-muted">The yellow dot is you. Search a place or tap the map to move it.</p>
          </aside>
        </div>
      </div>
      <PharmacyDrawer pharmacy={open} position={position} onClose={() => setOpen(null)} />
    </>
  );
}
