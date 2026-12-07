const pad = (n) => String(n).padStart(2, '0');

export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function dayLabel(date, now = new Date()) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (dayKey(date) === dayKey(now)) return 'Today';
  if (dayKey(date) === dayKey(tomorrow)) return 'Tomorrow';
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function groupTripsByDay(trips, now = new Date()) {
  const sorted = [...trips].sort((a, b) => Date.parse(a.departure_time) - Date.parse(b.departure_time));
  const groups = [];
  for (const t of sorted) {
    const d = new Date(t.departure_time);
    const key = dayKey(d);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) { g = { key, label: dayLabel(d, now), trips: [] }; groups.push(g); }
    g.trips.push(t);
  }
  return groups;
}

export function filterTrips(trips, { text = '', date = '' } = {}) {
  const q = text.trim().toLowerCase();
  return trips.filter((t) => {
    if (q && !`${t.origin} ${t.destination}`.toLowerCase().includes(q)) return false;
    if (date && dayKey(new Date(t.departure_time)) !== date) return false;
    return true;
  });
}