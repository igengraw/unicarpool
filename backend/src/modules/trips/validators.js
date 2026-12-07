const fail = (error) => ({ ok: false, error });
const text = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 120;
const toNum = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN);
const inRange = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;

export function validateNewTrip(b = {}, now = Date.now()) {
  if (!text(b.origin) || !text(b.destination)) return fail('origin and destination are required (max 120 characters)');
  const when = typeof b.departureTime === 'string' ? Date.parse(b.departureTime) : NaN;
  if (Number.isNaN(when) || when <= now) return fail('departureTime must be a future date-time');
  const seats = Number(b.seats);
  if (!Number.isInteger(seats) || seats < 1 || seats > 8) return fail('seats must be 1-8');

  const c = { origin_lat: toNum(b.originLat), origin_lng: toNum(b.originLng), dest_lat: toNum(b.destLat), dest_lng: toNum(b.destLng) };
  if (Object.values(c).some(Number.isNaN)) return fail('Select the start and the destination on the map');
  if (!inRange(c.origin_lat, -90, 90) || !inRange(c.dest_lat, -90, 90) || !inRange(c.origin_lng, -180, 180) || !inRange(c.dest_lng, -180, 180))
    return fail('coordinates are out of range');

  return {
    ok: true,
    value: {
      origin: b.origin.trim(), destination: b.destination.trim(),
      departure_time: new Date(when).toISOString(),
      seats_total: seats, seats_available: seats, ...c,
    },
  };
}

export function resolveSearchWindow(q = {}, now = Date.now(), days = 30) {
  const from = q.from === undefined || q.from === '' ? now : Date.parse(q.from);
  const to = q.to === undefined || q.to === '' ? now + days * 24 * 3600e3 : Date.parse(q.to);
  if (Number.isNaN(from) || Number.isNaN(to)) return fail('from and to must be ISO date-times');
  if (from > to) return fail('from must be before to');
  return { ok: true, from: new Date(from).toISOString(), to: new Date(to).toISOString() };
}