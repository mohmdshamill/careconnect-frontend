import { LocateFixed, MapPin, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui";

interface Place { place_id: number; display_name: string; lat: string; lon: string }

/**
 * Place search using OpenStreetMap's Nominatim service. Its usage policy forbids
 * search-as-you-type, so a request is sent only on Enter or the Search button.
 */
export function MapSearch({ onSelect, onLocate }: { onSelect: (lat: number, lng: number) => void; onLocate?: () => void }) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async () => {
    const q = query.trim();
    if (q.length < 3 || busy) return setMessage(q.length < 3 ? "Type at least 3 letters" : "");
    setBusy(true);
    setMessage("");
    setPlaces([]);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: "jsonv2", limit: "5", countrycodes: "in" })}`);
      if (!res.ok) throw new Error();
      const found: Place[] = await res.json();
      setPlaces(found);
      if (!found.length) setMessage("No place found. Try a nearby town or landmark.");
    } catch {
      setMessage("Search isn't available right now. Tap the map instead.");
    }
    setBusy(false);
  };

  const choose = (p: Place) => {
    setQuery(p.display_name);
    setPlaces([]);
    onSelect(Number(p.lat), Number(p.lon));
  };

  return (
    <div className="mb-2">
      {/* Not a <form>: this sits inside other forms. */}
      <div role="search" className="flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            search();
          }}
          placeholder="Search a place or landmark"
          aria-label="Search a place on the map"
          className="field min-w-40 flex-1"
        />
        <Button variant="secondary" size="sm" busy={busy} onClick={search}><Search className="size-4" /> Find</Button>
        {onLocate && (
          <Button variant="secondary" size="sm" onClick={() => (setPlaces([]), setMessage(""), onLocate())}><LocateFixed className="size-4" /> Near me</Button>
        )}
      </div>
      {places.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {places.map((p) => (
            <li key={p.place_id}>
              <button type="button" onClick={() => choose(p)} className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-pine-50">
                <MapPin className="mt-0.5 size-4 shrink-0 text-pine-700" aria-hidden />{p.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {message && <p className="mt-1.5 text-sm text-muted" role="status">{message}</p>}
    </div>
  );
}
