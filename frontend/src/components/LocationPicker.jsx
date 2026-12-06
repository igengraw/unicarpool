import { MapContainer, TileLayer, CircleMarker, Tooltip, Polyline, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER, TILES } from '../lib/mapConfig.js';

function Clicks({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) });
  return null;
}

export default function LocationPicker({ origin, destination, onPick }) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={10} className="map picker" scrollWheelZoom>
      <TileLayer url={TILES.url} attribution={TILES.attribution} />
      <Clicks onPick={onPick} />
      {origin && (
        <CircleMarker center={[origin.lat, origin.lng]} radius={9} pathOptions={{ color: '#08427b', fillColor: '#1168bd', fillOpacity: 0.95 }}>
          <Tooltip permanent direction="right" offset={[10, 0]}>Start</Tooltip>
        </CircleMarker>
      )}
      {destination && (
        <CircleMarker center={[destination.lat, destination.lng]} radius={9} pathOptions={{ color: '#1b7f3b', fillColor: '#2ecc71', fillOpacity: 0.95 }}>
          <Tooltip permanent direction="right" offset={[10, 0]}>Destination</Tooltip>
        </CircleMarker>
      )}
      {origin && destination && (
        <Polyline positions={[[origin.lat, origin.lng], [destination.lat, destination.lng]]} pathOptions={{ color: '#e67e22', dashArray: '6 6' }} />
      )}
    </MapContainer>
  );
}