import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

/** GET a path and refetch when it changes. Pass null to skip. */
export function useFetch<T>(path: string | null, refreshMs?: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(path));
  const latest = useRef(path);
  latest.current = path;

  const load = useCallback(async () => {
    if (!path) return;
    try {
      const result = await api<T>(path);
      if (latest.current !== path) return; // a newer request has replaced this one
      setData(result);
      setError("");
    } catch (e) {
      if (latest.current === path) setError((e as Error).message);
    } finally {
      if (latest.current === path) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    setData(undefined);
    setError("");
    setLoading(Boolean(path));
    load();
    if (!refreshMs) return;
    const id = setInterval(load, refreshMs);
    return () => clearInterval(id);
  }, [load, refreshMs, path]);

  return { data, error, loading, reload: load };
}

export function useGeolocation() {
  const [position, setPosition] = useState<{ lat: number; lng: number }>();
  const [status, setStatus] = useState("");
  const locate = () => {
    if (!navigator.geolocation) return setStatus("Your browser can't share location");
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude });
        const metres = Math.round(p.coords.accuracy);
        const range = metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${metres} m`;
        setStatus(
          metres > 200
            ? `Your device placed you only within ${range}. Tap the map where you are to correct it`
            : `Location found, accurate to about ${range}`,
        );
      },
      (e) =>
        setStatus(
          e.code === e.PERMISSION_DENIED
            ? "Location permission is blocked. Allow it in your browser, or tap the map where you are"
            : "Couldn't get your location. Tap the map where you are",
        ),
      // Ask for GPS or Wi-Fi accuracy and never reuse a cached position.
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };
  /** Manual correction from a map tap. */
  const place = (lat: number, lng: number) => {
    setPosition({ lat, lng });
    setStatus("Using the point you picked on the map");
  };
  return { position, status, locate, place };
}
