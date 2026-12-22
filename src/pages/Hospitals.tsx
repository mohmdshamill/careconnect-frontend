import { MapPin, Search, Stethoscope } from "lucide-react";
import { motion } from "motion/react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Map } from "../components/Map";
import { Alert, Button, Empty, PageHeader, Spinner } from "../components/ui";
import { distanceKm, money } from "../lib/format";
import { useFetch, useGeolocation } from "../lib/hooks";
import { images } from "../lib/images";
import type { Hospital } from "../lib/types";

export function Hospitals() {
  const [params, setParams] = useSearchParams();
  const { data, loading, error } = useFetch<Hospital[]>(`/hospitals?${params}`);
  const { data: specializations = [] } = useFetch<string[]>("/hospitals/specializations");

  const { position, status, locate, place } = useGeolocation();
  // Nearest first once the location is known; hospitals without a map pin go last.
  const list = data
    ?.map((h) => ({ ...h, km: position && h.latitude != null && h.longitude != null ? distanceKm(position, h.latitude, h.longitude) : null }))
    .sort((a, b) => (position ? (a.km ?? 1e9) - (b.km ?? 1e9) : 0));

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const entries = [...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]).filter(([, v]) => v);
    setParams(Object.fromEntries(entries));
  };

  return (
    <>
      <PageHeader title="Hospitals and doctors" image={images.hospital}>
        Choose a hospital to see its doctors, free tokens and estimated waiting time.
      </PageHeader>
      <div className="shell py-8">
        <form key={params.toString()} onSubmit={submit} className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <input name="q" defaultValue={params.get("q") ?? ""} placeholder="Doctor, hospital or speciality" aria-label="Search" className="field" />
          <input name="city" defaultValue={params.get("city") ?? ""} placeholder="City" aria-label="City" className="field" />
          <select name="specialization" defaultValue={params.get("specialization") ?? ""} aria-label="Speciality" className="field">
            <option value="">All specialities</option>
            {specializations.map((s) => <option key={s}>{s}</option>)}
          </select>
          <Button type="submit"><Search className="size-4" /> Search</Button>
        </form>

        <div className="mt-5">
          <Map
            className="h-72"
            onPick={place}
            onLocate={locate}
            points={[
              ...(position ? [{ id: "me", ...position, title: "You are here", me: true }] : []),
              ...(list ?? []).filter((h) => h.latitude != null && h.longitude != null).map((h) => ({ id: h.id, lat: h.latitude!, lng: h.longitude!, title: h.name, detail: h.city })),
            ]}
          />
          <p className="mt-1.5 text-sm text-muted" role="status">{status || "Search a place, press Near me or tap the map to sort hospitals by distance."}</p>
        </div>

        <div className="mt-8">
          {error && <Alert>{error}</Alert>}
          {loading && <Spinner />}
          {data?.length === 0 && (
            <Empty icon={<Stethoscope />} title="No hospitals match">
              Try a shorter search or another city. Hospitals appear here once an admin has verified them.
            </Empty>
          )}
          <ul className="grid gap-5 md:grid-cols-2">
            {list?.map((h, i) => (
              <motion.li key={h.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.05 }}>
                <Link to={`/hospitals/${h.id}`} className="panel block h-full transition hover:-translate-y-0.5 hover:border-pine-500 hover:shadow-lg">
                  <h2 className="text-xl">{h.name}</h2>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {h.address}, {h.city}
                    {position && <b className="whitespace-nowrap text-ink">{h.km != null ? `${h.km} km` : "no map pin"}</b>}
                  </p>
                  <ul className="mt-4 divide-y divide-line">
                    {h.doctors.slice(0, 3).map((d) => (
                      <li key={d.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                        <span><b>{d.name}</b> <span className="text-muted">{d.specialization}</span></span>
                        <span className="font-semibold tabular-nums">{money(d.fee)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm font-bold text-pine-700">
                    {h.doctors.length > 3 ? `See all ${h.doctors.length} doctors` : "View tokens"}
                  </p>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
