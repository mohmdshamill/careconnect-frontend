import { CalendarX, Check, HeartHandshake } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DashTitle } from "../components/DashShell";
import { Alert, Badge, Button, buttonClass, Empty, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { dateTime, label, money, niceDate, niceTime } from "../lib/format";
import { useFetch } from "../lib/hooks";
import type { Booking, HomeVisit, VisitStatus } from "../lib/types";

export function MyBookings() {
  const [tab, setTab] = useState<"tokens" | "visits">("tokens");
  return (
    <>
      <DashTitle title="My bookings">Your hospital tokens and home visit requests.</DashTitle>
      <div>
        <div role="tablist" className="mb-6 inline-flex rounded-xl bg-pine-50 p-1">
          {(["tokens", "visits"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === t ? "bg-white shadow-sm" : "text-muted"}`}>
              {t === "tokens" ? "Hospital tokens" : "Home visits"}
            </button>
          ))}
        </div>
        {tab === "tokens" ? <Tokens /> : <Visits />}
      </div>
    </>
  );
}

function Tokens() {
  const { data, loading, error } = useFetch<Booking[]>("/bookings/mine", 30000);
  if (loading) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;
  if (!data?.length) {
    return (
      <Empty icon={<CalendarX />} title="No tokens yet">
        <Link to="/hospitals" className={`${buttonClass()} mt-3`}>Find a doctor</Link>
      </Empty>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-pine-50">
          <tr>{["Token", "Doctor", "Date and time", "Booking", "Payment", "Status"].map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {data.map((b) => (
            <tr key={b.id} className="border-t border-line align-top">
              <td className="px-3 py-2.5">
                <Link to={`/bookings/${b.id}`} aria-label={`Open token ${b.tokenNumber}`} className="grid size-11 place-items-center rounded-t-xl rounded-b-md bg-pine-800 font-display text-lg font-extrabold text-white tabular-nums">{b.tokenNumber}</Link>
              </td>
              <td className="px-3 py-2.5 whitespace-nowrap"><b className="block">{b.doctor.name}</b><span className="text-muted">{b.hospital.name}</span></td>
              <td className="px-3 py-2.5 whitespace-nowrap">{niceDate(b.date)}<span className="block text-muted">{niceTime(b.startTime)}</span></td>
              <td className="px-3 py-2.5 whitespace-nowrap"><Link to={`/bookings/${b.id}`} className="font-semibold text-pine-700 underline">{b.code}</Link></td>
              <td className="px-3 py-2.5 whitespace-nowrap">{b.payment ? <>{money(b.payment.amount)} <Badge status={b.payment.status} /></> : "Not paid"}</td>
              <td className="px-3 py-2.5"><Badge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const STEPS: VisitStatus[] = ["REQUESTED", "ACCEPTED", "ON_THE_WAY", "IN_PROGRESS", "COMPLETED"];

function Tracker({ visit }: { visit: HomeVisit }) {
  const reached = STEPS.indexOf(visit.status);
  return (
    <ol className="mt-4 grid grid-cols-5">
      {STEPS.map((step, i) => {
        const done = i <= reached;
        const event = visit.history.find((h) => h.status === step);
        return (
          <li key={step} aria-current={i === reached ? "step" : undefined} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={`absolute top-3 right-1/2 h-0.5 w-full ${done ? "bg-pine-600" : "bg-line"}`} />}
            <motion.span initial={false} animate={{ scale: i === reached ? 1.15 : 1 }} className={`relative z-10 grid size-6 place-items-center rounded-full ${done ? "bg-pine-600 text-white" : "border-2 border-line bg-white"}`}>
              {done && <Check className="size-3.5" aria-hidden />}
            </motion.span>
            <span className={`mt-1.5 text-[11px] leading-tight sm:text-xs ${done ? "font-bold" : "text-muted"}`}>{label(step)}</span>
            {event && <span className="hidden text-[11px] text-muted sm:block">{dateTime(event.at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Visits() {
  const { data, loading, error, reload } = useFetch<HomeVisit[]>("/home-visits/mine", 20000);
  const [actionError, setActionError] = useState("");
  const [confirming, setConfirming] = useState("");

  const cancel = async (id: string) => {
    setActionError("");
    try {
      await api(`/home-visits/${id}/cancel`, { method: "POST" });
    } catch (e) {
      setActionError((e as Error).message);
    }
    setConfirming("");
    reload();
  };

  if (loading) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;
  if (!data?.length) {
    return (
      <Empty icon={<HeartHandshake />} title="No home visits yet">
        <Link to="/home-care" className={`${buttonClass()} mt-3`}>Request a home checkup</Link>
      </Empty>
    );
  }
  return (
    <ul className="space-y-4">
      {actionError && <Alert>{actionError}</Alert>}
      {data.map((v) => (
        <li key={v.id} className="panel">
          <div className="flex items-start justify-between gap-3">
            <div>
              <b>{v.service}</b>
              <p className="text-sm text-muted">{v.provider.name}, <a href={`tel:${v.provider.phone}`} className="font-semibold text-pine-700">{v.provider.phone}</a></p>
              <p className="text-sm">{niceDate(v.date)}, {niceTime(v.time)} at {v.address}</p>
              <p className="text-xs text-muted">{v.code}</p>
            </div>
            <Badge status={v.status} />
          </div>
          {STEPS.includes(v.status) && <Tracker visit={v} />}
          {v.status === "REJECTED" && <p className="mt-3 text-sm text-coral">This provider can't take the visit. You can request another provider.</p>}
          {["REQUESTED", "ACCEPTED"].includes(v.status) && (
            <div className="mt-4 flex gap-2">
              <Button variant="danger" size="sm" onClick={() => (confirming === v.id ? cancel(v.id) : setConfirming(v.id))}>
                {confirming === v.id ? "Yes, cancel this visit" : "Cancel visit"}
              </Button>
              {confirming === v.id && <Button variant="ghost" size="sm" onClick={() => setConfirming("")}>Keep it</Button>}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
