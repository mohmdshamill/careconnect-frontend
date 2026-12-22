import { ChevronRight, UserX } from "lucide-react";
import { useState } from "react";
import { LocationField, type Coords } from "../../components/LocationField";
import { PasswordInput } from "../../components/PasswordInput";
import { Alert, Badge, Button, Field, Spinner, useSubmit } from "../../components/ui";
import { api } from "../../lib/api";
import { dateKey, money, niceTime } from "../../lib/format";
import { useFetch } from "../../lib/hooks";
import type { Doctor, Hospital, QueueSession } from "../../lib/types";
import { Section, text, VerificationNotice } from "./shared";

export function HospitalPanel() {
  const { data, loading, error, reload } = useFetch<Hospital | null>("/hospital");
  const [tab, setTab] = useState("queue");
  if (loading) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;

  const tabs = data ? [["queue", "Today's queue"], ["doctors", "Doctors"], ["profile", "Hospital details"]] : [];
  const active = data ? tab : "profile";

  return (
    <>
      <VerificationNotice status={data?.status} />
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, title]) => (
          <Button key={key} size="sm" variant={active === key ? "primary" : "secondary"} onClick={() => setTab(key)} aria-pressed={active === key}>{title}</Button>
        ))}
      </div>
      {active === "queue" && <Queue />}
      {active === "doctors" && data && <Doctors doctors={data.doctors} reload={reload} />}
      {active === "profile" && <Profile hospital={data ?? null} reload={reload} />}
    </>
  );
}

function Profile({ hospital, reload }: { hospital: Hospital | null; reload: () => void }) {
  const [coords, setCoords] = useState<Coords>(hospital?.latitude != null ? { lat: hospital.latitude, lng: hospital.longitude! } : null);
  const form = useSubmit(async (f) => {
    await api("/hospital", {
      method: "PUT",
      body: {
        name: text(f, "name"), description: text(f, "description"), address: text(f, "address"),
        city: text(f, "city"), phone: text(f, "phone"), latitude: coords?.lat ?? null, longitude: coords?.lng ?? null,
      },
    });
    reload();
  });
  return (
    <Section title="Hospital details">
      <form onSubmit={form.onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Hospital name"><input name="name" required defaultValue={hospital?.name} className="field" /></Field>
        <Field label="Phone"><input name="phone" type="tel" required defaultValue={hospital?.phone} className="field" /></Field>
        <Field label="Address"><input name="address" required defaultValue={hospital?.address} className="field" /></Field>
        <Field label="City"><input name="city" required defaultValue={hospital?.city} className="field" /></Field>
        <Field label="Description" className="sm:col-span-2"><textarea name="description" rows={2} maxLength={500} defaultValue={hospital?.description ?? ""} className="field" /></Field>
        <div className="sm:col-span-2"><LocationField value={coords} onChange={setCoords} /></div>
        <div className="space-y-3 sm:col-span-2">
          {form.error && <Alert>{form.error}</Alert>}
          {form.done && <Alert tone="success">Details saved.</Alert>}
          <Button type="submit" busy={form.busy}>Save details</Button>
        </div>
      </form>
    </Section>
  );
}

function DoctorForm({ doctor, onSaved }: { doctor?: Doctor; onSaved: () => void }) {
  const form = useSubmit(async (f, element) => {
    await api(doctor ? `/hospital/doctors/${doctor.id}` : "/hospital/doctors", {
      method: doctor ? "PUT" : "POST",
      body: {
        name: text(f, "name"), specialization: text(f, "specialization"), qualification: text(f, "qualification"),
        fee: Number(f.get("fee")), avgConsultMinutes: Number(f.get("avg")), delayMinutes: Number(f.get("delay") || 0),
        isActive: doctor ? f.get("isActive") === "on" : true,
        email: text(f, "email") || undefined, phone: text(f, "phone") || undefined, password: String(f.get("password") || "") || undefined,
      },
    });
    if (!doctor) element.reset();
    onSaved();
  });
  return (
    <form onSubmit={form.onSubmit} className="grid gap-3 sm:grid-cols-3">
      <Field label="Doctor's name"><input name="name" required defaultValue={doctor?.name} className="field" /></Field>
      <Field label="Speciality"><input name="specialization" required defaultValue={doctor?.specialization} className="field" /></Field>
      <Field label="Qualification"><input name="qualification" defaultValue={doctor?.qualification ?? ""} className="field" /></Field>
      <Field label="Fee (₹)"><input name="fee" type="number" min={0} required defaultValue={doctor?.fee} className="field" /></Field>
      <Field label="Minutes per patient"><input name="avg" type="number" min={2} max={120} required defaultValue={doctor?.avgConsultMinutes ?? 10} className="field" /></Field>
      <Field label="Current delay (minutes)"><input name="delay" type="number" min={0} max={300} defaultValue={doctor?.delayMinutes ?? 0} className="field" /></Field>
      <Field label="Doctor's email (login)"><input name="email" type="email" required={!doctor} defaultValue={doctor?.user?.email} autoComplete="off" className="field" /></Field>
      <Field label="Doctor's phone"><input name="phone" type="tel" required={!doctor} defaultValue={doctor?.user?.phone ?? ""} autoComplete="off" className="field" /></Field>
      <Field label={doctor?.user ? "New password" : "Password"} hint={doctor?.user ? "Leave empty to keep the current one" : "At least 8 characters"}>
        <PasswordInput name="password" required={!doctor} minLength={8} maxLength={72} autoComplete="new-password" />
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
        <Button type="submit" size="sm" busy={form.busy}>{doctor ? "Save doctor" : "Add doctor"}</Button>
        {doctor && (
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="isActive" defaultChecked={doctor.isActive} className="size-4 accent-pine-700" /> Accepting bookings
          </label>
        )}
        {form.done && <span className="text-sm font-semibold text-pine-700" role="status">Saved</span>}
      </div>
      {form.error && <div className="sm:col-span-3"><Alert>{form.error}</Alert></div>}
    </form>
  );
}

function Doctors({ doctors, reload }: { doctors: Doctor[]; reload: () => void }) {
  return (
    <>
      <Section title="Add a doctor">
        <p className="mb-4 text-sm text-muted">Each doctor logs in with these details and adds their own weekly sessions.</p>
        <DoctorForm onSaved={reload} />
      </Section>
      {doctors.map((d) => (
        <details key={d.id} className="panel">
          <summary className="cursor-pointer font-bold">
            {d.name} <span className="font-normal text-muted">{d.specialization}, {money(d.fee)}</span>
            {!d.isActive && <span className="ml-2 text-sm text-coral">Not accepting bookings</span>}
          </summary>
          <div className="mt-4">
            <DoctorForm doctor={d} onSaved={reload} />
          </div>
        </details>
      ))}
    </>
  );
}

function Queue() {
  const [date, setDate] = useState(dateKey());
  const { data, loading, error, reload } = useFetch<QueueSession[]>(`/hospital/sessions?date=${date}`, 15000);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState("");
  const isToday = date === dateKey();

  const next = async (id: string, outcome: "COMPLETED" | "NO_SHOW") => {
    setBusy(id);
    setActionError("");
    try {
      await api(`/hospital/sessions/${id}/next`, { body: { outcome } });
      await reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
    setBusy("");
  };

  return (
    <Section title="Token queue">
      <Field label="Date" className="mb-4 max-w-52"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" /></Field>
      {(error || actionError) && <Alert>{error || actionError}</Alert>}
      {loading && <Spinner />}
      {data?.length === 0 && <p className="text-muted">No tokens booked for this date.</p>}
      <div className="space-y-4">
        {data?.map((s) => {
          const current = s.bookings.find((b) => b.status === "IN_CONSULTATION");
          const waiting = s.bookings.filter((b) => b.status === "CONFIRMED").length;
          return (
            <div key={s.id} className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <b>{s.doctor.name}</b>
                  <p className="text-sm text-muted">{niceTime(s.startTime)} to {niceTime(s.endTime)}, {waiting} waiting</p>
                  <p className="text-sm">{current ? <>Now with token <b>{current.tokenNumber}</b> ({current.patientName})</> : "No one is with the doctor"}</p>
                </div>
                {isToday && (waiting > 0 || current) && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" busy={busy === s.id} onClick={() => next(s.id, "COMPLETED")}>
                      {waiting ? "Call next token" : "Finish consultation"} <ChevronRight className="size-4" />
                    </Button>
                    {current && <Button size="sm" variant="danger" disabled={busy === s.id} onClick={() => next(s.id, "NO_SHOW")}><UserX className="size-4" /> Mark no show</Button>}
                  </div>
                )}
              </div>
              <ul className="mt-3 divide-y divide-line">
                {s.bookings.map((b) => (
                  <li key={b.id} className="flex items-center gap-3 py-2 text-sm">
                    <b className="w-8 tabular-nums">{b.tokenNumber}</b>
                    <span className="flex-1">{b.patientName} <span className="text-muted">{b.code}</span></span>
                    <Badge status={b.status} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
