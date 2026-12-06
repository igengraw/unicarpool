export const formatCoords = (lat, lng) => `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;

export function shortName(data) {
  const a = data?.address;
  if (a) {
    const street = a.road || a.neighbourhood || a.suburb;
    const city = a.city || a.town || a.village;
    const s = [street, city].filter(Boolean).join(', ');
    if (s) return s;
  }
  return (data?.display_name || '').split(',').slice(0, 2).join(',').trim();
}

export async function describePlace(lat, lng, { fetchImpl = globalThis.fetch } = {}) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=${lat}&lon=${lng}`;
    const res = await fetchImpl(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) throw new Error(`geocoder status ${res.status}`);
    return shortName(await res.json()) || formatCoords(lat, lng);
  } catch {
    return formatCoords(lat, lng);
  }
}