import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { MapSearch } from "./MapSearch";

export interface Point { id: string; lat: number; lng: number; title: string; detail?: string; me?: boolean }

const INDIA: [number, number] = [20.6, 78.9];

function Fit({ points }: { points: Point[] }) {
  const map = useMap();
  const signature = points.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    // With your own position known, frame you and the three closest places.
    const me = points.find((p) => p.me);
    const away = (p: Point) => (me ? (p.lat - me.lat) ** 2 + (p.lng - me.lng) ** 2 : 0);
    const shown = me ? [...points].sort((a, b) => away(a) - away(b)).slice(0, 4) : points;
    if (shown.length === 1) map.setView([shown[0].lat, shown[0].lng], 15);
    else if (shown.length > 1) map.fitBounds(shown.map((p) => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 15 });
  }, [signature, map]);
  return null;
}

function Picker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** A map with `onPick` also gets a place search bar; `onLocate` adds "Near me". */
export function Map({ points, onPick, onLocate, className = "h-80" }: { points: Point[]; onPick?: (lat: number, lng: number) => void; onLocate?: () => void; className?: string }) {
  return (
    <div>
      {onPick && <MapSearch onSelect={onPick} onLocate={onLocate} />}
      {/* "isolate" keeps Leaflet's high z-index below the sticky header. */}
      <div className={`isolate overflow-hidden rounded-2xl border border-line ${className}`}>
      <MapContainer center={INDIA} zoom={4} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={9}
            pathOptions={{ color: "#fff", weight: 3, fillColor: p.me ? "#f4ac2b" : "#0c4a45", fillOpacity: 1 }}
          >
            <Popup>
              <strong>{p.title}</strong>
              {p.detail && <div>{p.detail}</div>}
            </Popup>
          </CircleMarker>
        ))}
        <Fit points={points} />
        {onPick && <Picker onPick={onPick} />}
      </MapContainer>
      </div>
    </div>
  );
}
