import { useState } from 'react';
import { api } from '../api.js';
import LocationPicker from '../components/LocationPicker.jsx';
import { describePlace, formatCoords } from '../lib/geocoding.js';

const round = (n) => Math.round(n * 1e6) / 1e6;

export default function CreateTrip() {
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [mode, setMode] = useState('origin');
  const [departureTime, setDepartureTime] = useState('');
  const [seats, setSeats] = useState(3);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function pick(latlng) {
    const point = { lat: round(latlng.lat), lng: round(latlng.lng) };
    const set = mode === 'origin' ? setOrigin : setDestination;
    set({ ...point, name: formatCoords(point.lat, point.lng) });
    if (mode === 'origin') setMode('destination');
    const name = await describePlace(point.lat, point.lng);
    set((p) => (p && p.lat === point.lat && p.lng === point.lng ? { ...p, name } : p));
  }

  async function submit(e) {
    e.preventDefault(); setMessage(''); setError('');
    if (!origin || !destination) { setError('Click the map to choose the start and the destination.'); return; }
    try {
      await api.createTrip({
        origin: origin.name, destination: destination.name,
        originLat: origin.lat, originLng: origin.lng, destLat: destination.lat, destLng: destination.lng,
        departureTime: new Date(departureTime).toISOString(), seats: Number(seats),
      });
      setMessage('Trip created. It now appears on the home page.');
      setOrigin(null); setDestination(null); setMode('origin');
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="card">
      <h2>Offer a ride</h2>
      <div className="row">
        <button type="button" className={mode === 'origin' ? '' : 'secondary'} onClick={() => setMode('origin')}>1. Set start</button>
        <button type="button" className={mode === 'destination' ? '' : 'secondary'} onClick={() => setMode('destination')}>2. Set destination</button>
        <span className="muted">Click the map to place the selected point.</span>
      </div>
      <LocationPicker origin={origin} destination={destination} onPick={pick} />
      <form onSubmit={submit}>
        <label>From (you can edit the name)
          <input value={origin?.name ?? ''} disabled={!origin} placeholder="Click the map to set the start"
            onChange={(e) => setOrigin({ ...origin, name: e.target.value })} required />
        </label>
        <label>To (you can edit the name)
          <input value={destination?.name ?? ''} disabled={!destination} placeholder="Click the map to set the destination"
            onChange={(e) => setDestination({ ...destination, name: e.target.value })} required />
        </label>
        <label>Date and time <input type="datetime-local" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} required /></label>
        <label>Free seats <input type="number" min="1" max="8" value={seats} onChange={(e) => setSeats(e.target.value)} required /></label>
        <button type="submit">Create trip</button>
      </form>
      {message && <p className="ok">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}