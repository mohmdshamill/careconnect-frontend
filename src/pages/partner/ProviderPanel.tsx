import { useState } from "react";
import { Alert, Badge, Button, Field, Spinner, useSubmit } from "../../components/ui";
import { api } from "../../lib/api";
import { label, niceDate, niceTime, SERVICES } from "../../lib/format";
import { useFetch } from "../../lib/hooks";
import type { CareProvider, HomeVisit, VisitStatus } from "../../lib/types";
import { Section, text, VerificationNotice } from "./shared";

const ACTIONS: Partial<Record<VisitStatus, [VisitStatus, string][]>> = {
  REQUESTED: [["ACCEPTED", "Accept"], ["REJECTED", "Decline"]],
  ACCEPTED: [["ON_THE_WAY", "Start travel"], ["REJECTED", "Decline"]],
  ON_THE_WAY: [["IN_PROGRESS", "Start visit"]],
  IN_PROGRESS: [["COMPLETED", "Complete visit"]],
};

export function ProviderPanel() {
  const { data, loading, error, reload } = useFetch<CareProvider | null>("/provider");
  if (loading) return <Spinner />;
  if (error) return <Alert>{error}</Alert>;
  return (
    <>
      <VerificationNotice status={data?.status} />
      {data && <Requests />}
      <Profile provider={data ?? null} reload={reload} />
    </>
  );
}

function Requests() {
  const { data, loading, error, reload } = useFetch<HomeVisit[]>("/provider/visits", 20000);
  const [actionError, setActionError] = useState("");

  const update = async (id: string, status: VisitStatus) => {
    setActionError("");
    try {
      await api(`/provider/visits/${id}/status`, { body: { status } });
    } catch (e) {
      setActionError((e as Error).message);
    }
    reload();
  };

  return (
    <Section title="Visit requests">
      {(error || actionError) && <Alert>{error || actionError}</Alert>}
      {loading && <Spinner />}
      {data?.length === 0 && <p className="text-muted">No requests yet.</p>}
      <ul className="divide-y divide-line">
        {data?.map((v) => (
          <li key={v.id} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm">
                <b className="text-base">{v.service}</b>
                <p>{niceDate(v.date)}, {niceTime(v.time)}</p>
                <p>{v.patient.name}{v.patient.phone && <>, <a href={`tel:${v.patient.phone}`} className="font-semibold text-pine-700">{v.patient.phone}</a></>}</p>
                <p className="text-muted">{v.address}, {v.city}</p>
                {v.latitude != null && (
                  <a href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=17/${v.latitude}/${v.longitude}`} target="_blank" rel="noreferrer" className="font-semibold text-pine-700">Open map</a>
                )}
                {v.notes && <p className="mt-1">Note: {v.notes}</p>}
              </div>
              <Badge status={v.status} />
            </div>
            <div className="mt-3 flex gap-2">
              {ACTIONS[v.status]?.map(([status, title]) => (
                <Button key={status} size="sm" variant={status === "REJECTED" ? "danger" : "primary"} onClick={() => update(v.id, status)} aria-label={`${title}: ${label(v.status)} request ${v.code}`}>{title}</Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Profile({ provider, reload }: { provider: CareProvider | null; reload: () => void }) {
  const form = useSubmit(async (f) => {
    await api("/provider", {
      method: "PUT",
      body: {
        name: text(f, "name"), city: text(f, "city"), phone: text(f, "phone"), description: text(f, "description"),
        services: f.getAll("services").map(String),
      },
    });
    reload();
  });
  return (
    <Section title="Care team details">
      <form onSubmit={form.onSubmit} className="grid gap-4 sm:grid-cols-3">
        <Field label="Team or agency name"><input name="name" required defaultValue={provider?.name} className="field" /></Field>
        <Field label="Phone"><input name="phone" type="tel" required defaultValue={provider?.phone} className="field" /></Field>
        <Field label="City"><input name="city" required defaultValue={provider?.city} className="field" /></Field>
        <Field label="Description" className="sm:col-span-3"><textarea name="description" rows={2} maxLength={500} defaultValue={provider?.description ?? ""} className="field" /></Field>
        <fieldset className="sm:col-span-3">
          <legend className="mb-2 text-sm font-semibold">Services you offer</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {SERVICES.map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="services" value={s} defaultChecked={provider?.services.includes(s)} className="size-4 accent-pine-700" /> {s}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-3 sm:col-span-3">
          {form.error && <Alert>{form.error}</Alert>}
          {form.done && <Alert tone="success">Details saved.</Alert>}
          <Button type="submit" busy={form.busy}>Save details</Button>
        </div>
      </form>
    </Section>
  );
}
