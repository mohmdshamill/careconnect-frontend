import { Trash2 } from "lucide-react";
import { useState } from "react";
import { LocationField, type Coords } from "../../components/LocationField";
import { Alert, Button, Field, Spinner, useSubmit } from "../../components/ui";
import { api } from "../../lib/api";
import { dateTime, label } from "../../lib/format";
import { useFetch } from "../../lib/hooks";
import type { MyPharmacy, StockStatus } from "../../lib/types";
import { Section, text, VerificationNotice } from "./shared";

const STATUSES: StockStatus[] = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"];

export function PharmacyPanel() {
  const { data, loading, error, reload } = useFetch<MyPharmacy | null>("/pharmacy");
  if (loading) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;
  return (
    <>
      <VerificationNotice status={data?.status} />
      {data && <Stock pharmacy={data} reload={reload} />}
      <Profile pharmacy={data ?? null} reload={reload} />
    </>
  );
}

function Stock({ pharmacy, reload }: { pharmacy: MyPharmacy; reload: () => void }) {
  const [rowError, setRowError] = useState("");
  const form = useSubmit(async (f, element) => {
    await api("/pharmacy/stock", {
      body: {
        name: text(f, "name"), genericName: text(f, "genericName"), form: text(f, "form"), strength: text(f, "strength"),
        status: text(f, "status"), price: f.get("price") ? Number(f.get("price")) : null,
      },
    });
    element.reset();
    reload();
  });

  const run = async (action: Promise<unknown>) => {
    setRowError("");
    try {
      await action;
      reload();
    } catch (e) {
      setRowError((e as Error).message);
    }
  };

  return (
    <Section title="Medicine stock">
      <form onSubmit={form.onSubmit} className="grid items-end gap-3 sm:grid-cols-3">
        <Field label="Medicine name"><input name="name" required className="field" /></Field>
        <Field label="Generic name"><input name="genericName" className="field" /></Field>
        <Field label="Form">
          <select name="form" className="field">{["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Drops", "Inhaler", "Other"].map((v) => <option key={v}>{v}</option>)}</select>
        </Field>
        <Field label="Strength"><input name="strength" placeholder="500 mg" className="field" /></Field>
        <Field label="Availability">
          <select name="status" className="field">{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        </Field>
        <Field label="Price (₹, optional)"><input name="price" type="number" min={0} step="0.01" className="field" /></Field>
        <div className="space-y-3 sm:col-span-3">
          {form.error && <Alert>{form.error}</Alert>}
          <Button type="submit" busy={form.busy}>Save medicine</Button>
        </div>
      </form>

      {rowError && <div className="mt-3"><Alert>{rowError}</Alert></div>}
      <ul className="mt-5 divide-y divide-line">
        {pharmacy.stock.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <span className="min-w-48 flex-1">
              <b>{s.medicine.name} {s.medicine.strength}</b> {s.medicine.form}
              <span className="block text-xs text-muted">Updated {dateTime(s.updatedAt)}</span>
            </span>
            <select
              aria-label={`Availability of ${s.medicine.name}`}
              value={s.status}
              onChange={(e) => run(api("/pharmacy/stock", { body: { ...s.medicine, id: undefined, status: e.target.value, price: s.price } }))}
              className="field w-40!"
            >
              {STATUSES.map((v) => <option key={v} value={v}>{label(v)}</option>)}
            </select>
            <Button size="sm" variant="danger" aria-label={`Remove ${s.medicine.name}`} onClick={() => run(api(`/pharmacy/stock/${s.id}`, { method: "DELETE" }))}>
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
        {!pharmacy.stock.length && <li className="py-3 text-muted">No medicines listed yet.</li>}
      </ul>
    </Section>
  );
}

function Profile({ pharmacy, reload }: { pharmacy: MyPharmacy | null; reload: () => void }) {
  const [coords, setCoords] = useState<Coords>(pharmacy?.latitude != null ? { lat: pharmacy.latitude, lng: pharmacy.longitude! } : null);
  const form = useSubmit(async (f) => {
    await api("/pharmacy", {
      method: "PUT",
      body: {
        name: text(f, "name"), address: text(f, "address"), city: text(f, "city"), phone: text(f, "phone"),
        openTime: text(f, "openTime"), closeTime: text(f, "closeTime"), latitude: coords?.lat ?? null, longitude: coords?.lng ?? null,
      },
    });
    reload();
  });
  return (
    <Section title="Pharmacy details">
      <form onSubmit={form.onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Pharmacy name"><input name="name" required defaultValue={pharmacy?.name} className="field" /></Field>
        <Field label="Phone"><input name="phone" type="tel" required defaultValue={pharmacy?.phone} className="field" /></Field>
        <Field label="Address"><input name="address" required defaultValue={pharmacy?.address} className="field" /></Field>
        <Field label="City"><input name="city" required defaultValue={pharmacy?.city} className="field" /></Field>
        <Field label="Opens"><input name="openTime" type="time" required defaultValue={pharmacy?.openTime ?? "09:00"} className="field" /></Field>
        <Field label="Closes" hint="Use the same time as opening for 24 hours"><input name="closeTime" type="time" required defaultValue={pharmacy?.closeTime ?? "21:00"} className="field" /></Field>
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
