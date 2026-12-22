import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { addDays, dateKey, duration, money, niceDate, niceTime } from "../lib/format";
import { useFetch } from "../lib/hooks";
import type { Booking, Doctor, Hospital, SessionSlot } from "../lib/types";
import { Alert, Button, buttonClass, Spinner } from "./ui";

const option = "block w-full rounded-xl border border-line bg-white px-3 py-2 text-left text-sm hover:border-pine-500 disabled:opacity-50";

/** Guided booking inside the chat: hospital, doctor, date, session, confirm. */
export function ChatBooking({ hospitalId, onClose }: { hospitalId?: string; onClose: () => void }) {
  const { user } = useAuth();
  const { data: hospitals, error, loading } = useFetch<Hospital[]>("/hospitals");
  const [picked, setPicked] = useState(hospitalId ?? "");
  const [doctor, setDoctor] = useState<Doctor>();
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<SessionSlot>();
  const [name, setName] = useState(user?.name ?? "");
  const [booking, setBooking] = useState<Booking>();
  const [busy, setBusy] = useState(false);
  const [bookError, setBookError] = useState("");
  const slots = useFetch<SessionSlot[]>(doctor && date ? `/doctors/${doctor.id}/availability?date=${date}` : null, 20000);
  const hospital = hospitals?.find((h) => h.id === picked);

  const back = () => {
    setBookError("");
    if (slot) setSlot(undefined);
    else if (date) setDate("");
    else if (doctor) setDoctor(undefined);
    else if (picked) setPicked("");
    else onClose();
  };

  const confirm = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBookError("");
    try {
      setBooking(await api<Booking>("/bookings", { body: { doctorId: doctor!.id, scheduleId: slot!.scheduleId, date, patientName: name } }));
    } catch (err) {
      setBookError((err as Error).message);
      slots.reload();
    }
    setBusy(false);
  };

  if (booking) {
    return (
      <div className="rounded-2xl bg-pine-50 p-3 text-sm">
        <p className="font-bold">Token {booking.tokenNumber} is held for 10 minutes.</p>
        <p>Pay {money(booking.fee)} to confirm it.</p>
        <Link to={`/bookings/${booking.id}`} onClick={onClose} className={`${buttonClass("accent", "sm")} mt-2`}>Pay now</Link>
      </div>
    );
  }

  const days = doctor ? Array.from({ length: 15 }, (_, i) => addDays(i)).filter((d) => doctor.schedules.some((s) => s.dayOfWeek === d.getDay())) : [];
  const live = slots.data?.find((s) => s.scheduleId === slot?.scheduleId);

  return (
    <div className="space-y-2 rounded-2xl bg-pine-50 p-3">
      <button onClick={back} className="flex items-center gap-1 text-xs font-bold text-pine-700"><ArrowLeft className="size-3.5" aria-hidden /> Back</button>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}

      {hospitals && !hospital && (
        <>
          <p className="text-sm font-bold">Which hospital?</p>
          {!hospitals.length && <p className="text-sm text-muted">No verified hospitals yet.</p>}
          {hospitals.map((h) => (
            <button key={h.id} onClick={() => setPicked(h.id)} className={option}><b>{h.name}</b><span className="block text-muted">{h.city}</span></button>
          ))}
        </>
      )}

      {hospital && !doctor && (
        <>
          <p className="text-sm font-bold">Doctors at {hospital.name}</p>
          {!hospital.doctors.length && <p className="text-sm text-muted">No doctors are available.</p>}
          {hospital.doctors.map((d) => (
            <button key={d.id} onClick={() => setDoctor(d)} disabled={!d.schedules.length} className={option}>
              <b>{d.name}</b>
              <span className="block text-muted">{d.specialization}, {money(d.fee)}{!d.schedules.length && ", no sessions"}</span>
            </button>
          ))}
        </>
      )}

      {doctor && !date && (
        <>
          <p className="text-sm font-bold">Which day for {doctor.name}?</p>
          <div className="grid grid-cols-2 gap-2">
            {days.map((d) => <button key={dateKey(d)} onClick={() => setDate(dateKey(d))} className={option}>{niceDate(dateKey(d))}</button>)}
          </div>
        </>
      )}

      {doctor && date && !slot && (
        <>
          <p className="text-sm font-bold">Tokens on {niceDate(date)}</p>
          {slots.loading && <Spinner />}
          {slots.error && <Alert>{slots.error}</Alert>}
          {slots.data?.map((s) => (
            <button key={s.scheduleId} onClick={() => setSlot(s)} disabled={!s.availableTokens} className={option}>
              <b>{niceTime(s.startTime)} to {niceTime(s.endTime)}</b>
              <span className="block text-muted">{s.availableTokens} free, {s.bookedTokens} booked, of {s.maxTokens}</span>
              {s.estimate && <span className="block text-muted">Next token {s.nextToken}, about {duration(s.estimate.waitMinutes)} wait</span>}
            </button>
          ))}
        </>
      )}

      {doctor && slot && (
        <form onSubmit={confirm} className="space-y-2">
          <p className="text-sm">
            <b>{doctor.name}</b>, {niceDate(date)}, {niceTime(slot.startTime)}. {live?.availableTokens ?? slot.availableTokens} tokens free.
          </p>
          {bookError && <Alert>{bookError}</Alert>}
          {user?.role === "PATIENT" ? (
            <>
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} aria-label="Patient's name" placeholder="Patient's name" className="field" />
              <Button type="submit" variant="accent" size="sm" busy={busy}>Book token {live?.nextToken ?? slot.nextToken}</Button>
            </>
          ) : user ? (
            <p className="text-sm text-muted">Log in with a patient account to book.</p>
          ) : (
            <Link to="/login" state={{ from: `/hospitals/${picked}` }} onClick={onClose} className={buttonClass("accent", "sm")}>Log in to book</Link>
          )}
        </form>
      )}
    </div>
  );
}
