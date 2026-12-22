import { CreditCard, Landmark, Printer, Smartphone } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TokenSlip } from "../components/TokenSlip";
import { Alert, Badge, Button, buttonClass, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { clock, dateTime, duration, label, methodName, money, niceDate, niceTime } from "../lib/format";
import { useFetch } from "../lib/hooks";
import type { Booking } from "../lib/types";

const METHODS = [
  { value: "UPI", title: "UPI", icon: Smartphone },
  { value: "CARD", title: "Card", icon: CreditCard },
  { value: "NET_BANKING", title: "Net banking", icon: Landmark },
];

export function BookingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: b, loading, error, reload } = useFetch<Booking>(`/bookings/${id}`, 20000);
  const [method, setMethod] = useState("UPI");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [actionError, setActionError] = useState("");

  if (loading) return <Spinner />;
  if (!b) return <div className="shell py-12"><Alert>{error}</Alert></div>;

  const act = async (path: string, body?: unknown) => {
    setBusy(true);
    setActionError("");
    try {
      await api(`/bookings/${b.id}/${path}`, { method: "POST", body });
      setConfirming(false);
    } catch (e) {
      setActionError((e as Error).message);
    }
    await reload();
    setBusy(false);
  };

  const isPatient = user?.role === "PATIENT";
  const cancellable = isPatient && ["CONFIRMED", "PENDING_PAYMENT"].includes(b.status);

  return (
    <div className="bg-pine-50 py-10">
      <div className="shell grid max-w-4xl items-start gap-6 md:grid-cols-[20rem_1fr]">
        <div className="printable">
          <TokenSlip
            number={b.tokenNumber}
            title={b.hospital.name}
            subtitle={`${b.doctor.name}, ${b.doctor.specialization}`}
            footer={
              <dl className="space-y-1.5">
                {[
                  ["Patient", b.patientName],
                  ["Date", niceDate(b.date)],
                  ["Session", `${niceTime(b.startTime)} to ${niceTime(b.endTime)}`],
                  ["Booking ID", b.code],
                  ["Status", label(b.status)],
                  ...(b.payment
                    ? [
                        ["Amount", money(b.payment.amount)],
                        ["Paid by", methodName(b.payment.method)],
                        ["Reference", b.payment.reference],
                        ["Paid on", dateTime(b.payment.paidAt)],
                        ...(b.payment.refundedAt ? [["Refunded on", dateTime(b.payment.refundedAt)]] : []),
                      ]
                    : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
                {b.payment && <p className="pt-2 text-center text-xs text-muted">Demo receipt. No real money was charged.</p>}
              </dl>
            }
          />
        </div>

        <div className="no-print space-y-4">
          <div className="panel">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-2xl">Your booking</h1>
              <Badge status={b.status} />
            </div>
            <p className="mt-1 text-sm text-muted">{b.hospital.address}, {b.hospital.city}. Phone <a href={`tel:${b.hospital.phone}`} className="font-semibold text-pine-700">{b.hospital.phone}</a></p>
            {b.estimate && (
              <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-pine-50 p-4 text-center">
                <Stat value={String(b.estimate.patientsAhead)} text="ahead of you" />
                <Stat value={duration(b.estimate.waitMinutes)} text="estimated wait" />
                <Stat value={clock(b.estimate.expectedAt)} text="expected around" />
              </div>
            )}
            {b.currentToken > 0 && b.status === "CONFIRMED" && <p className="mt-3 text-sm font-semibold">Now serving token {b.currentToken}.</p>}
            {b.status === "IN_CONSULTATION" && <div className="mt-4"><Alert tone="success">Your token is being called. Please go to the doctor.</Alert></div>}
          </div>

          {actionError && <Alert>{actionError}</Alert>}

          {isPatient && b.status === "PENDING_PAYMENT" && (
            <div className="panel">
              <h2 className="text-xl">Pay {money(b.fee)} to confirm</h2>
              <p className="mt-1 text-sm text-muted">This token is held for 10 minutes.</p>
              <fieldset className="mt-4 grid grid-cols-3 gap-2">
                <legend className="sr-only">Payment method</legend>
                {METHODS.map(({ value, title, icon: Icon }) => (
                  <label key={value} className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-sm font-bold has-focus-visible:outline-3 has-focus-visible:outline-marigold ${method === value ? "border-pine-800 bg-pine-50" : "border-line"}`}>
                    <input type="radio" name="method" className="sr-only" checked={method === value} onChange={() => setMethod(value)} />
                    <Icon className="size-5" aria-hidden />
                    {title}
                  </label>
                ))}
              </fieldset>
              <div className="my-4"><Alert tone="info">Demo payment. We don't ask for card or bank details and no money moves.</Alert></div>
              <Button variant="accent" className="w-full" busy={busy} onClick={() => act("pay", { method })}>Pay {money(b.fee)}</Button>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {b.payment && <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" /> Print receipt</Button>}
            {isPatient && <Link to="/bookings" className={buttonClass("ghost")}>All my bookings</Link>}
            {cancellable && !confirming && <Button variant="danger" onClick={() => setConfirming(true)}>Cancel booking</Button>}
          </div>
          {cancellable && confirming && (
            <div className="panel border-coral/40">
              <p className="font-semibold">Cancel token {b.tokenNumber}?</p>
              <p className="text-sm text-muted">{b.payment ? "Your payment will be marked as refunded." : "The token will be released."}</p>
              <div className="mt-3 flex gap-3">
                <Button variant="danger" busy={busy} onClick={() => act("cancel")}>Cancel booking</Button>
                <Button variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const Stat = ({ value, text }: { value: string; text: string }) => (
  <div>
    <b className="block font-display text-xl sm:text-2xl">{value}</b>
    <span className="text-xs text-muted">{text}</span>
  </div>
);
