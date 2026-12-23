import { CalendarDays, Clock, MapPin, Phone, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Map } from "../components/Map";
import { Alert, Button, buttonClass, Field, PageHeader, Spinner, useSubmit } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { addDays, clock, dateKey, DAYS, duration, money, niceTime, distanceKm } from "../lib/format";
import { useFetch, useGeolocation } from "../lib/hooks";
import { images } from "../lib/images";
import type { Booking, Doctor, Hospital, SessionSlot } from "../lib/types";

export function HospitalDetail() {
  const { id } = useParams();
  const { data: hospital, loading, error } = useFetch<Hospital>(`/hospitals/${id}`);
  const [selected, setSelected] = useState<string>();

  if (loading) return <Spinner />;
  if (!hospital) return <div className="shell py-12"><Alert>{error}</Alert></div>;

  return (
    <>
      <PageHeader eyebrow="Hospital" title={hospital.name} image={images.hospitalsHero}>
        {hospital.description}
        <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{hospital.address}, {hospital.city}</span>
          <a href={`tel:${hospital.phone}`} className="flex items-center gap-1.5 font-semibold text-pine-700"><Phone className="size-4" aria-hidden />{hospital.phone}</a>
        </span>
      </PageHeader>
      <div className="shell grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0 space-y-4">
          <h2 className="text-2xl">Doctors</h2>
          {hospital.doctors.length === 0 && <p className="text-muted">This hospital has not added doctors yet.</p>}
          {hospital.doctors.map((d) => (
            <article key={d.id} className="panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg">{d.name}</h3>
                  <p className="text-sm text-muted">{d.specialization}{d.qualification && `, ${d.qualification}`}</p>
                  <p className="mt-1 text-sm">
                    <b>{money(d.fee)}</b> consultation
                    {d.delayMinutes > 0 && <span className="ml-2 rounded-full bg-marigold-soft px-2 py-0.5 text-xs font-bold">Running {duration(d.delayMinutes)} late</span>}
                  </p>
                </div>
                <Button variant={selected === d.id ? "secondary" : "primary"} onClick={() => setSelected(selected === d.id ? undefined : d.id)} aria-expanded={selected === d.id}>
                  {selected === d.id ? "Close" : "See tokens"}
                </Button>
              </div>
              <AnimatePresence initial={false}>
                {selected === d.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <BookingPanel doctor={d} />
                  </motion.div>
                )}
              </AnimatePresence>
            </article>
          ))}
        </section>
        {hospital.latitude != null && hospital.longitude != null && (
          <aside>
            <h2 className="mb-4 text-2xl">Location</h2>
            <HospitalMap id={hospital.id} name={hospital.name} lat={hospital.latitude} lng={hospital.longitude} />
          </aside>
        )}
      </div>
    </>
  );
}

function BookingPanel({ doctor }: { doctor: Doctor }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const days = Array.from({ length: 15 }, (_, i) => addDays(i)).filter((d) => doctor.schedules.some((s) => s.dayOfWeek === d.getDay()));
  const [date, setDate] = useState(days[0] ? dateKey(days[0]) : "");
  const [scheduleId, setScheduleId] = useState("");
  const { data: slots, loading, error, reload } = useFetch<SessionSlot[]>(date ? `/doctors/${doctor.id}/availability?date=${date}` : null, 30000);
  const slot = slots?.find((s) => s.scheduleId === scheduleId && s.availableTokens > 0);

  const form = useSubmit(async (f) => {
    try {
      const booking = await api<Booking>("/bookings", { body: { doctorId: doctor.id, scheduleId, date, patientName: f.get("patientName") } });
      navigate(`/bookings/${booking.id}`);
    } catch (e) {
      reload();
      throw e;
    }
  });

  if (!days.length) {
    return <p className="mt-4 text-sm text-muted">No consultation days in the next two weeks.</p>;
  }
  const weekly = [...new Set(doctor.schedules.map((s) => DAYS[s.dayOfWeek].slice(0, 3)))].join(", ");

  return (
    <div className="mt-5 border-t border-line pt-5">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays className="size-4" aria-hidden /> Pick a date <span className="font-normal text-muted">(consults {weekly})</span></p>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => {
          const key = dateKey(d);
          return (
            <button key={key} onClick={() => (setDate(key), setScheduleId(""))} aria-pressed={date === key} className={`min-w-16 rounded-xl border px-3 py-2 text-center transition ${date === key ? "border-pine-800 bg-pine-800 text-white" : "border-line hover:border-pine-500"}`}>
              <span className="block text-xs">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
              <span className="font-display text-xl font-bold">{d.getDate()}</span>
              <span className="block text-xs">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
            </button>
          );
        })}
      </div>

      {error && <Alert>{error}</Alert>}
      {loading && <Spinner text="Checking tokens" />}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {slots?.map((s) => (
          <button key={s.scheduleId} disabled={!s.availableTokens} onClick={() => setScheduleId(s.scheduleId)} aria-pressed={scheduleId === s.scheduleId} className={`rounded-xl border-2 p-4 text-left transition disabled:opacity-50 ${scheduleId === s.scheduleId ? "border-pine-800 bg-pine-50" : "border-line hover:border-pine-500"}`}>
            <b>{niceTime(s.startTime)} to {niceTime(s.endTime)}</b>
            <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <Users className="size-4" aria-hidden />
              {s.availableTokens ? `${s.availableTokens} free, ${s.bookedTokens} booked, of ${s.maxTokens} tokens` : "No tokens left"}
            </span>
            {s.estimate && (
              <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                <Clock className="size-4" aria-hidden />
                Token {s.nextToken}: about {duration(s.estimate.waitMinutes)} wait, near {clock(s.estimate.expectedAt)}
              </span>
            )}
          </button>
        ))}
      </div>

      {slot && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">Token map <span className="font-normal text-muted">(crossed out means booked or passed)</span></p>
          <ul className="flex flex-wrap gap-1.5">
            {Array.from({ length: slot.maxTokens }, (_, i) => i + 1).map((n) => {
              const free = slot.freeNumbers.includes(n);
              return (
                <li key={n} aria-label={`Token ${n} ${free ? "free" : "not available"}`} className={`grid size-8 place-items-center rounded-lg text-xs font-bold tabular-nums ${n === slot.nextToken ? "bg-marigold" : free ? "bg-pine-100" : "bg-line/60 text-muted line-through"}`}>
                  {n}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {slot &&
        (user?.role === "PATIENT" ? (
          <form onSubmit={form.onSubmit} className="mt-4 space-y-3">
            {form.error && <Alert>{form.error}</Alert>}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field label="Patient's name" className="flex-1"><input name="patientName" required maxLength={80} defaultValue={user.name} className="field" /></Field>
              <Button type="submit" variant="accent" busy={form.busy}>Book token {slot.nextToken}</Button>
            </div>
          </form>
        ) : user ? (
          <p className="mt-4 text-sm text-muted">Log in with a patient account to book tokens.</p>
        ) : (
          <Link to="/login" state={{ from: location.pathname }} className={`${buttonClass("accent")} mt-4`}>Log in to book</Link>
        ))}
    </div>
  );
}

/** The hospital's pin, plus your own position and the distance once chosen. */
function HospitalMap({ id, name, lat, lng }: { id: string; name: string; lat: number; lng: number }) {
  const { position, status, locate, place } = useGeolocation();
  return (
    <div>
      <Map
        onPick={place}
        onLocate={locate}
        points={[{ id, lat, lng, title: name }, ...(position ? [{ id: "me", ...position, title: "You are here", me: true }] : [])]}
      />
      <p className="mt-1.5 text-sm text-muted" role="status">
        {position ? <><b className="text-ink">{distanceKm(position, lat, lng)} km away</b> in a straight line. {status}</> : status || "Search your place or press Near me to see the distance."}
      </p>
    </div>
  );
}
