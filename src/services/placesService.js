import axios from 'axios';
import { calculateDistance } from './locationService';

// Dois servidores Overpass como fallback
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const CATEGORY_MAP = {
  restaurant: { label: 'Restaurante', emoji: '🍽️', color: '#EF4444' },
  cafe: { label: 'Café', emoji: '☕', color: '#92400E' },
  fast_food: { label: 'Fast Food', emoji: '🍔', color: '#F59E0B' },
  pharmacy: { label: 'Farmácia', emoji: '💊', color: '#10B981' },
  park: { label: 'Parque', emoji: '🌳', color: '#059669' },
  supermarket: { label: 'Supermercado', emoji: '🛒', color: '#3B82F6' },
  bank: { label: 'Banco', emoji: '🏦', color: '#8B5CF6' },
  hospital: { label: 'Hospital', emoji: '🏥', color: '#DC2626' },
  school: { label: 'Escola', emoji: '🏫', color: '#F59E0B' },
  bar: { label: 'Bar', emoji: '🍺', color: '#D97706' },
  bakery: { label: 'Padaria', emoji: '🥐', color: '#B45309' },
  hotel: { label: 'Hotel', emoji: '🏨', color: '#7C3AED' },
  gym: { label: 'Academia', emoji: '💪', color: '#DC2626' },
  default: { label: 'Local', emoji: '📍', color: '#6B7280' },
};

export function getCategoryInfo(category) {
  return CATEGORY_MAP[category] || CATEGORY_MAP.default;
}

function buildQuery(lat, lon, radius) {
  // Inclui node E way — a maioria dos lugares no OSM é polígono (way)
  return `
[out:json][timeout:30];
(
  node["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bar|bakery|bank|hospital|school)$"](around:${radius},${lat},${lon});
  way["amenity"~"^(restaurant|cafe|fast_food|pharmacy|bar|bakery|bank|hospital|school)$"](around:${radius},${lat},${lon});
  node["leisure"="park"](around:${radius},${lat},${lon});
  way["leisure"="park"](around:${radius},${lat},${lon});
  node["shop"~"^(supermarket|gym|bakery)$"](around:${radius},${lat},${lon});
  way["shop"~"^(supermarket|gym|bakery)$"](around:${radius},${lat},${lon});
);
out center 80;
`;
}

function parseElement(el, userLat, userLon) {
  if (!el.tags?.name) return null;

  // `node` tem lat/lon direto; `way` tem center.lat/center.lon
  const elLat = el.lat ?? el.center?.lat;
  const elLon = el.lon ?? el.center?.lon;
  if (!elLat || !elLon) return null;

  const amenity = el.tags?.amenity || el.tags?.leisure || el.tags?.shop || 'default';
  const catInfo = CATEGORY_MAP[amenity] || CATEGORY_MAP.default;

  return {
    id: `${el.type}-${el.id}`,
    name: el.tags.name,
    lat: elLat,
    lon: elLon,
    category: amenity,
    categoryLabel: catInfo.label,
    emoji: catInfo.emoji,
    color: catInfo.color,
    distance: calculateDistance(userLat, userLon, elLat, elLon),
    tags: el.tags,
  };
}

export async function fetchNearbyPlaces(lat, lon, radius = 2000) {
  const query = buildQuery(lat, lon, radius);
  const encoded = `data=${encodeURIComponent(query)}`;

  let lastError;
  for (const url of OVERPASS_URLS) {
    try {
      const response = await axios.post(url, encoded, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 30000,
      });

      const elements = response.data?.elements || [];

      const places = elements
        .map(el => parseElement(el, lat, lon))
        .filter(Boolean)
        // Remove duplicatas por nome + proximidade
        .reduce((acc, place) => {
          const dup = acc.find(
            p => p.name === place.name && Math.abs(p.distance - place.distance) < 50
          );
          if (!dup) acc.push(place);
          return acc;
        }, [])
        .sort((a, b) => a.distance - b.distance);

      return places;
    } catch (err) {
      lastError = err;
      // Tenta o próximo servidor
    }
  }

  throw lastError || new Error('Não foi possível buscar lugares próximos.');
}
