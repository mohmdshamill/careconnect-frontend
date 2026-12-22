const pad = (n: number) => String(n).padStart(2, "0");

export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};
export const niceDate = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
export const niceTime = (hhmm: string) =>
  new Date(`2000-01-01T${hhmm}:00`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const duration = (min: number) =>
  min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ""}`.trim();
export const label = (status: string) => status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ");
export const methodName = (m: string) => (m === "UPI" ? "UPI" : label(m));
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const SERVICES = ["General checkup", "Nursing care", "Sample collection", "Physiotherapy", "Elderly care", "Wound dressing", "Vaccination"];

/** Straight-line distance in km, to one decimal. */
export function distanceKm(a: { lat: number; lng: number }, lat: number, lng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lng - a.lng) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
}
