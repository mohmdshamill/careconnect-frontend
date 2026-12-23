import { CheckCircle2, HeartHandshake, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LocationField, type Coords } from "../components/LocationField";
import { Alert, Button, buttonClass, Empty, Field, PageHeader, Spinner, useSubmit } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { addDays, dateKey, SERVICES } from "../lib/format";
import { useFetch } from "../lib/hooks";
import { images } from "../lib/images";
import type { CareProvider } from "../lib/types";

export function HomeCare() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [service, setService] = useState("");
  const [city, setCity] = useState("");
  const [providerId, setProviderId] = useState("");
  const [coords, setCoords] = useState<Coords>(null);
  const params = new URLSearchParams({ ...(service ? { service } : {}), ...(city.trim() ? { city: city.trim() } : {}) });
  const { data, loading, error } = useFetch<CareProvider[]>(`/home-care/providers?${params}`);
  const provider = data?.find((p) => p.id === providerId);

  const form = useSubmit(async (f) => {
    await api("/home-visits", {
      body: {
        providerId,
        service: f.get("service"),
        date: f.get("date"),
        time: f.get("time"),
        address: f.get("address"),
        city: f.get("city"),
        notes: f.get("notes"),
        latitude: coords?.lat,
        longitude: coords?.lng,
      },
    });
    navigate("/bookings");
  });

  return (
    <>
      <PageHeader eyebrow="Home care" title="Checkup at home, without the queue" image={images.homeCareHero}>
        Choose a verified care team, tell them when and where, and follow the visit until it's done.
      </PageHeader>
      <div className="shell grid gap-8 py-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-xl">Choose a provider</h2>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <select value={service} onChange={(e) => setService(e.target.value)} aria-label="Service" className="field">
              <option value="">All services</option>
              {SERVICES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" aria-label="City" className="field" />
          </div>
          {error && <Alert>{error}</Alert>}
          {loading && <Spinner />}
          {data?.length === 0 && <Empty icon={<HeartHandshake />} title="No providers match">Try another service or city.</Empty>}
          <ul className="space-y-3">
            {data?.map((p) => (
              <li key={p.id}>
                <button onClick={() => setProviderId(p.id)} aria-pressed={providerId === p.id} className={`w-full rounded-2xl border-2 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${providerId === p.id ? "border-pine-800 bg-pine-50" : "border-line hover:border-pine-500"}`}>
                  <span className="flex items-center justify-between gap-3">
                    <b className="font-display text-lg">{p.name}</b>
                    {providerId === p.id && <CheckCircle2 className="size-5 text-pine-700" aria-hidden />}
                  </span>
                  {p.description && <span className="mt-1 block text-sm text-muted">{p.description}</span>}
                  <span className="mt-2 flex flex-wrap gap-x-4 text-sm">
                    <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{p.city}</span>
                    <span className="flex items-center gap-1.5"><Phone className="size-4" aria-hidden />{p.phone}</span>
                  </span>
                  <span className="mt-3 flex flex-wrap gap-1.5">
                    {p.services.map((s) => <span key={s} className="rounded-full bg-pine-100 px-2.5 py-1 text-xs font-semibold">{s}</span>)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel self-start lg:sticky lg:top-20">
          <h2 className="mb-4 text-xl">Visit details</h2>
          {!user ? (
            <>
              <p className="mb-4 text-muted">Log in as a patient to send a request.</p>
              <Link to="/login" state={{ from: "/home-care" }} className={buttonClass("accent")}>Log in to continue</Link>
            </>
          ) : user.role !== "PATIENT" ? (
            <p className="text-muted">Home visits are requested from patient accounts.</p>
          ) : !provider ? (
            <p className="text-muted">Select a provider to continue.</p>
          ) : (
            <form key={provider.id} onSubmit={form.onSubmit} className="space-y-4">
              {form.error && <Alert>{form.error}</Alert>}
              <Field label="Service">
                <select name="service" required defaultValue={provider.services.includes(service) ? service : provider.services[0]} className="field">
                  {provider.services.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date"><input name="date" type="date" required min={dateKey()} max={dateKey(addDays(30))} className="field" /></Field>
                <Field label="Time"><input name="time" type="time" required className="field" /></Field>
              </div>
              <Field label="Address"><input name="address" required maxLength={250} autoComplete="street-address" placeholder="House, street, landmark" className="field" /></Field>
              <Field label="City"><input name="city" required maxLength={60} defaultValue={provider.city} className="field" /></Field>
              <LocationField value={coords} onChange={setCoords} />
              <Field label="Notes for the care team (optional)"><textarea name="notes" rows={3} maxLength={500} className="field" /></Field>
              <Button type="submit" variant="accent" busy={form.busy} className="w-full">Send request</Button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
