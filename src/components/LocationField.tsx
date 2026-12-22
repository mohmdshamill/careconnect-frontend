import { useEffect } from "react";
import { useGeolocation } from "../lib/hooks";
import { Map } from "./Map";
import { Button } from "./ui";

export type Coords = { lat: number; lng: number } | null;

export function LocationField({ value, onChange }: { value: Coords; onChange: (c: Coords) => void }) {
  const { position, status, locate } = useGeolocation();
  useEffect(() => {
    if (position) onChange(position);
  }, [position]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">Map location (optional)</span>
        {value && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            Remove pin
          </Button>
        )}
      </div>
      <Map className="h-56" points={value ? [{ id: "pin", ...value, title: "Selected location" }] : []} onPick={(lat, lng) => onChange({ lat, lng })} onLocate={locate} />
      <p className="mt-1.5 text-xs text-muted">{status || "Search a place or tap the map to place a pin."}</p>
    </div>
  );
}
