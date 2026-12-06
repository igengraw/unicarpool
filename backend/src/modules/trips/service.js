import { HttpError } from '../../shared/httpError.js';
import * as repo from './repository.js';
import { eventBus } from '../../shared/eventBus.js';
import { log } from '../../shared/logger.js';
import { tripCancelled } from './events.js';
import { validateNewTrip, resolveSearchWindow } from './validators.js'

const isDate = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const text = (v) => typeof v === 'string' && v.trim().length > 0;

// FR3: search by start, destination, date and approximate time (from/to window)
export function search(token, q) {
  const w = resolveSearchWindow(q, Date.now());
  if (!w.ok) throw new HttpError(400, w.error);
  return repo.search(token, { origin: q.origin, destination: q.destination, from: w.from, to: w.to });
}

export const getTrip = (token, id) => repo.findById(token, id);

// FR2: driver creates a trip
export function createTrip(token, driverId, body) {
  const v = validateNewTrip(body, Date.now());
  if (!v.ok) throw new HttpError(400, v.error);
  return repo.create(token, { driver_id: driverId, ...v.value });
}

// FR5: driver edits a trip (passengers are notified by a database trigger, FR7)
export function updateTrip(token, id, b) {
  const fields = {};
  if (b.origin !== undefined) { if (!text(b.origin)) throw new HttpError(400, 'invalid origin'); fields.origin = b.origin.trim(); }
  if (b.destination !== undefined) { if (!text(b.destination)) throw new HttpError(400, 'invalid destination'); fields.destination = b.destination.trim(); }
  if (b.departureTime !== undefined) { if (!isDate(b.departureTime)) throw new HttpError(400, 'invalid departureTime'); fields.departure_time = b.departureTime; }
  if (!Object.keys(fields).length) throw new HttpError(400, 'nothing to update');
  return repo.update(token, id, fields);
}

// FR5: driver cancels a trip
// The event is published only after the update succeeded.
export async function cancelTrip(token, id, { update = repo.update, bus = eventBus } = {}) {
  const trip = await update(token, id, { status: 'cancelled' });
  log('info', 'trip_cancelled', { tripId: trip.id, driverId: trip.driver_id });
  await bus.publish(tripCancelled(trip));
  return trip;
}
