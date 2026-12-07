import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER, TILES } from '../lib/mapConfig.js';
import { dayLabel, formatTime } from '../lib/groupTrips.js';

function CameraControl({ trips, selected }) {
  const map = useMap();
  const ids = trips.map((t) => t.id).join(',');
  useEffect(() => {
    if (trips.length) map.fitBounds(trips.map((t) => [t.origin_lat, t.origin_lng]), { padding: [40, 40], maxZoom: 13 });
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selected) map.flyTo([selected.origin_lat, selected.origin_lng], Math.max(map.getZoom(), 12));
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function TripsMap({ trips, selectedId, onSelect, onReserve, currentUserId }) {
  const now = new Date();
  const mapped = trips.filter((t) => t.origin_lat != null && t.origin_lng != null);
  const selected = mapped.find((t) => t.id === selectedId);

  return (
    <MapContainer center={DEFAULT_CENTER} zoom={10} className="map" scrollWheelZoom>
      <TileLayer url={TILES.url} attribution={TILES.attribution} />
      <CameraControl trips={mapped} selected={selected} />

      {mapped.map((t) => {
        const isSelected = t.id === selectedId;
        return (
          <CircleMarker
            key={t.id}
            center={[t.origin_lat, t.origin_lng]}
            radius={isSelected ? 11 : 8}
            pathOptions={{ color: '#08427b', weight: 2, fillColor: isSelected ? '#e67e22' : '#1168bd', fillOpacity: 0.95 }}
            eventHandlers={{ click: () => onSelect(t.id) }}
          >
            <Tooltip permanent direction="right" offset={[10, 0]} className="flag">
              {dayLabel(new Date(t.departure_time), now)} {formatTime(t.departure_time)}
            </Tooltip>
            <Popup>
              <strong>{t.origin} → {t.destination}</strong>
              <div>Driver: {t.driver?.full_name} · Seats left: {t.seats_available}</div>
              {t.driver_id !== currentUserId && <button onClick={() => onReserve(t.id)}>Reserve a seat</button>}
            </Popup>
          </CircleMarker>
        );
      })}

      {selected && selected.dest_lat != null && (
        <>
          <Polyline positions={[[selected.origin_lat, selected.origin_lng], [selected.dest_lat, selected.dest_lng]]}
            pathOptions={{ color: '#e67e22', dashArray: '6 6' }} />
          <CircleMarker center={[selected.dest_lat, selected.dest_lng]} radius={7}
            pathOptions={{ color: '#1b7f3b', fillColor: '#2ecc71', fillOpacity: 0.95 }}>
            <Tooltip permanent direction="right" offset={[8, 0]}>Destination</Tooltip>
          </CircleMarker>
        </>
      )}
    </MapContainer>
  );
}