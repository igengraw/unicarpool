import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { groupTripsByDay, filterTrips, formatTime } from '../lib/groupTrips.js';
import TripsMap from '../components/TripsMap.jsx';

export default function Home({ user }) {
  const [trips, setTrips] = useState([]);
  const [filter, setFilter] = useState({ text: '', date: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => api.searchTrips().then(setTrips).catch((e) => setError(e.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const visible = useMemo(() => filterTrips(trips, filter), [trips, filter]);
  const groups = useMemo(() => groupTripsByDay(visible), [visible]);

  async function reserve(id) {
    setMessage(''); setError('');
    try { await api.reserve(id); setMessage('Seat reserved! See "My reservations".'); await load(); }
    catch (e) { setError(e.message); }
  }

  return (
    <div>
      <h2>Upcoming rides</h2>
      <div className="row">
        <input placeholder="Filter by place" value={filter.text} onChange={(e) => setFilter({ ...filter, text: e.target.value })} />
        <input type="date" value={filter.date} onChange={(e) => setFilter({ ...filter, date: e.target.value })} />
        {(filter.text || filter.date) && <button onClick={() => setFilter({ text: '', date: '' })}>Clear</button>}
      </div>
      {message && <p className="ok">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="home">
        <section>
          {loading && <p>Loading...</p>}
          {!loading && groups.length === 0 && <p>No upcoming rides. Be the first to offer one!</p>}
          {groups.map((g) => (
            <div key={g.key}>
              <h3 className="day">{g.label}</h3>
              <ul className="trips">
                {g.trips.map((t) => (
                  <li key={t.id} className={'trip' + (t.id === selectedId ? ' selected' : '')} onClick={() => setSelectedId(t.id)}>
                    <span className="time">{formatTime(t.departure_time)}</span>
                    <span className="info">
                      <strong>{t.origin} → {t.destination}</strong>
                      <span className="muted">Driver: {t.driver?.full_name} · Seats left: {t.seats_available}</span>
                    </span>
                    {t.driver_id === user?.id
                      ? <span className="badge">Your trip</span>
                      : <button onClick={(e) => { e.stopPropagation(); reserve(t.id); }}>Reserve</button>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
        <section className="map-col">
          <TripsMap trips={visible} selectedId={selectedId} onSelect={setSelectedId} onReserve={reserve} currentUserId={user?.id} />
        </section>
      </div>
    </div>
  );
}