import axios from 'axios';

const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';

function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

// Estima se há tráfego com base no horário (heurística)
function getTrafficLabel(seconds) {
  const hour = new Date().getHours();
  const isPeakHour = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19);
  if (!isPeakHour) return { label: 'Trânsito leve', color: '#10B981' };
  if (seconds < 600) return { label: 'Trânsito leve', color: '#10B981' };
  if (seconds < 1200) return { label: 'Trânsito moderado', color: '#F59E0B' };
  return { label: 'Trânsito intenso', color: '#EF4444' };
}

export async function getRoutes(originLat, originLon, destLat, destLon) {
  const url = `${OSRM_URL}/${originLon},${originLat};${destLon},${destLat}?overview=full&geometries=geojson&alternatives=true`;

  const response = await axios.get(url, { timeout: 15000 });

  if (response.data.code !== 'Ok' || !response.data.routes?.length) {
    throw new Error('Rota não encontrada para este destino.');
  }

  return response.data.routes.map((r, index) => {
    const traffic = getTrafficLabel(r.duration);
    return {
      id: index,
      coordinates: r.geometry.coordinates.map(([lon, lat]) => ({
        latitude: lat,
        longitude: lon,
      })),
      distance: r.distance,
      duration: r.duration,
      distanceText: formatDistance(r.distance),
      durationText: formatDuration(r.duration),
      trafficLabel: traffic.label,
      trafficColor: traffic.color,
      isMain: index === 0,
      label: index === 0 ? 'Rota principal' : `Alternativa ${index}`,
    };
  });
}
