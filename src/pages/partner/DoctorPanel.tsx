import { Check, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Alert, Badge, Button, Field, Spinner, useSubmit } from "../../components/ui";
import { api } from "../../lib/api";
import { dateKey, DAYS, methodName, money, niceTime } from "../../lib/format";
import { useFetch } from "../../lib/hooks";
import type { BookingStatus, Schedule } from "../../lib/types";
import { Section, text } from "./shared";

interface Me { name: string; specialization: string; fee: number; schedules: Schedule[]; hospital: { name: string; city: string } }
interface DoctorSession {
  id: string; startTime: string; endTime: string; maxTokens: number; currentToken: number;
  bookings: {
    id: string; code: string; tokenNumber: number; patientName: string; phone: string | null; email: string; status: BookingStatus;
    payment: null | { amount: number; method: string; status: "PAID" | "REFUNDED"; reference: string };
  }[];
}

type Patient = DoctorSession["bookings"][number];
type Mark = (id: string, outcome: "COMPLETED" | "NO_SHOW") => void;

const SEATS = {
  FREE: { name: "Free", style: "border border-dashed border-line text-muted" },
  PENDING_PAYMENT: { name: "Awaiting payment", style: "border-2 border-amber-400 bg-amber-50 text-amber-900" },
  CONFIRMED: { name: "Booked", style: "bg-pine-800 text-white" },
  IN_CONSULTATION: { name: "In consultation", style: "bg-sky-600 text-white" },
  COMPLETED: { name: "Seen", style: "bg-emerald-100 text-emerald-900" },
  NO_SHOW: { name: "Did not come", style: "bg-rose-100 text-rose-900" },
};

const markable = (b: Patient) => b.status !== "PENDING_PAYMENT" && b.status !== "CANCELLED";

function MarkButtons({ booking, busy, onMark }: { booking: Patient; busy: boolean; onMark: Mark }) {
  const button = "grid size-9 place-items-center rounded-lg border transition disabled:opacity-40";
  return (
    <span className="flex gap-1.5">
      <button type="button" title="Mark as seen" aria-label={`Mark token ${booking.tokenNumber} as seen`} aria-pressed={booking.status === "COMPLETED"} disabled={busy} onClick={() => onMark(booking.id, "COMPLETED")}
        className={`${button} ${booking.status === "COMPLETED" ? "border-emerald-600 bg-emerald-600 text-white" : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"}`}>
        <Check className="size-4" aria-hidden />
      </button>
      <button type="button" title="Mark as did not come" aria-label={`Mark token ${booking.tokenNumber} as did not come`} aria-pressed={booking.status === "NO_SHOW"} disabled={busy} onClick={() => onMark(booking.id, "NO_SHOW")}
        className={`${button} ${booking.status === "NO_SHOW" ? "border-rose-600 bg-rose-600 text-white" : "border-rose-300 text-rose-700 hover:bg-rose-50"}`}>
        <X className="size-4" aria-hidden />
      </button>
    </span>
  );
}

/** One square per token, like a cinema seat map. */
function SeatMap({ session, canMark, busy, onMark }: { session: DoctorSession; canMark: boolean; busy: boolean; onMark: Mark }) {
  const [picked, setPicked] = useState(0);
  const byToken = new Map(session.bookings.map((b) => [b.tokenNumber, b]));
  const selected = byToken.get(picked);
  return (
    <div className="mb-3 rounded-xl border border-line p-3 sm:p-4">
      <p className="mb-3 text-sm font-bold">Now serving: {session.currentToken ? `token ${session.currentToken}` : "not started"}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {Array.from({ length: session.maxTokens }, (_, i) => i + 1).map((n) => {
          const booking = byToken.get(n);
          const seat = SEATS[(booking?.status ?? "FREE") as keyof typeof SEATS];
          return (
            <button key={n} type="button" disabled={!booking} aria-pressed={picked === n} onClick={() => setPicked(picked === n ? 0 : n)}
              title={booking ? `${booking.patientName}: ${seat.name}` : seat.name} aria-label={`Token ${n}: ${booking ? `${booking.patientName}, ` : ""}${seat.name}`}
              className={`relative grid aspect-square place-items-center rounded-t-xl rounded-b-md text-sm font-bold tabular-nums transition ${seat.style} ${picked === n ? "ring-2 ring-pine-600 ring-offset-2" : ""}`}>
              {n}
              {booking?.status === "COMPLETED" && <Check className="absolute top-0.5 right-0.5 size-3" aria-hidden />}
              {booking?.status === "NO_SHOW" && <X className="absolute top-0.5 right-0.5 size-3" aria-hidden />}
            </button>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {Object.values(SEATS).map((s) => (
          <li key={s.name} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${s.style}`} />{s.name}</li>
        ))}
      </ul>
      {selected && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-pine-50 px-3 py-2.5 text-sm">
          <span><b>Token {selected.tokenNumber}: {selected.patientName}</b><span className="block text-muted">{selected.phone || selected.email}, {selected.payment?.status === "PAID" ? "paid" : "not paid"}</span></span>
          {canMark && markable(selected) && <MarkButtons booking={selected} busy={busy} onMark={onMark} />}
        </div>
      )}
    </div>
  );
}

function WeeklySessions({ schedules, reload }: { schedules: Schedule[]; reload: () => void }) {
  const [removeError, setRemoveError] = useState("");
  const form = useSubmit(async (f) => {
    await api("/doctor/schedules", {
      body: { dayOfWeek: Number(f.get("day")), startTime: text(f, "start"), endTime: text(f, "end"), maxTokens: Number(f.get("max")) },
    });
    reload();
  });
  const remove = async (id: string) => {
    try {
      await api(`/doctor/schedules/${id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      setRemoveError((e as Error).message);
    }
  };
  return (
    <Section title="Weekly sessions">
      <ul className="mb-3 flex flex-wrap gap-2">
        {schedules.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-full bg-pine-50 py-1 pr-1 pl-3 text-sm">
            {DAYS[s.dayOfWeek].slice(0, 3)} {niceTime(s.startTime)} to {niceTime(s.endTime)}, {s.maxTokens} tokens
            <button onClick={() => remove(s.id)} aria-label={`Remove ${DAYS[s.dayOfWeek]} session`} className="grid size-7 place-items-center rounded-full text-coral hover:bg-coral-soft"><Trash2 className="size-3.5" /></button>
          </li>
        ))}
        {!schedules.length && <li className="text-sm text-muted">Add a session so patients can book.</li>}
      </ul>
      <form onSubmit={form.onSubmit} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-5">
        <Field label="Day">
          <select name="day" defaultValue={1} className="field">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
        </Field>
        <Field label="Starts"><input name="start" type="time" required defaultValue="09:00" className="field" /></Field>
        <Field label="Ends"><input name="end" type="time" required defaultValue="13:00" className="field" /></Field>
        <Field label="Tokens"><input name="max" type="number" min={1} max={200} required defaultValue={20} className="field" /></Field>
        <Button type="submit" variant="secondary" busy={form.busy}>Add session</Button>
      </form>
      {(form.error || removeError) && <div className="mt-3"><Alert>{form.error || removeError}</Alert></div>}
    </Section>
  );
}

export function DoctorPanel() {
  const [date, setDate] = useState(dateKey());
  const me = useFetch<Me>("/doctor");
  const { data, loading, error, reload } = useFetch<DoctorSession[]>(`/doctor/sessions?date=${date}`, 15000);
  const [busy, setBusy] = useState(false);
  const [markError, setMarkError] = useState("");
  const canMark = date <= dateKey();

  const mark: Mark = async (id, outcome) => {
    setBusy(true);
    setMarkError("");
    try {
      await api(`/doctor/bookings/${id}/mark`, { method: "POST", body: { outcome } });
    } catch (e) {
      setMarkError((e as Error).message);
    }
    setBusy(false);
    reload();
  };

  return (
    <>
      {me.data && (
        <Section title={me.data.name}>
          <p className="text-sm">{me.data.specialization} at {me.data.hospital.name}, {me.data.hospital.city}. Fee {money(me.data.fee)}.</p>
        </Section>
      )}
      {me.data && <WeeklySessions schedules={me.data.schedules} reload={me.reload} />}
      <Section title="Booked patients">
        <Field label="Date" className="mb-4 max-w-52"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" /></Field>
        {(error || me.error || markError) && <Alert>{error || me.error || markError}</Alert>}
        {loading && <Spinner />}
        {data?.length === 0 && <p className="text-muted">No bookings on this date.</p>}
        <div className="space-y-6">
          {data?.map((s) => {
            const paid = s.bookings.filter((b) => b.payment?.status === "PAID");
            return (
              <div key={s.id}>
                <p className="mb-2 text-sm">
                  <b>{niceTime(s.startTime)} to {niceTime(s.endTime)}</b>: {s.bookings.length} of {s.maxTokens} tokens booked, {paid.length} paid,{" "}
                  {money(paid.reduce((n, b) => n + b.payment!.amount, 0))} collected
                </p>
                <SeatMap session={s} canMark={canMark} busy={busy} onMark={mark} />
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-pine-50">
                      <tr>{["Token", "Patient", "Contact", "Booking", "Payment", "Status", "Mark"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {s.bookings.map((b) => (
                        <tr key={b.id} className="border-t border-line align-top">
                          <td className="px-3 py-2.5 font-bold tabular-nums">{b.tokenNumber}</td>
                          <td className="px-3 py-2.5">{b.patientName}</td>
                          <td className="px-3 py-2.5">{b.phone}<span className="block text-muted">{b.email}</span></td>
                          <td className="px-3 py-2.5 whitespace-nowrap">{b.code}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {b.payment ? (
                              <>{money(b.payment.amount)} {methodName(b.payment.method)} <Badge status={b.payment.status} /><span className="block text-xs text-muted">{b.payment.reference}</span></>
                            ) : "Not paid"}
                          </td>
                          <td className="px-3 py-2.5"><Badge status={b.status} /></td>
                          <td className="px-3 py-2">{canMark && markable(b) && <MarkButtons booking={b} busy={busy} onMark={mark} />}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}
