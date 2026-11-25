export const REGIONAL_CITIES = [
  'Nova Hartz',
  'Araricá',
  'Sapiranga',
  'Parobé',
  'Campo Bom',
  'Igrejinha',
  'Taquara',
] as const;

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Nova Hartz': { lat: -29.5836, lng: -50.9036 },
  Araricá: { lat: -29.6131, lng: -50.9239 },
  Sapiranga: { lat: -29.6381, lng: -51.0069 },
  Parobé: { lat: -29.6286, lng: -50.835 },
  'Campo Bom': { lat: -29.6747, lng: -51.0606 },
  Igrejinha: { lat: -29.5744, lng: -50.7903 },
  Taquara: { lat: -29.6506, lng: -50.7814 },
};

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
