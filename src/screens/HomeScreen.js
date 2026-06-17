import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import MapView, { Marker, Circle, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useRoute } from '@react-navigation/native';
import { getLocation } from '../services/locationService';
import { fetchNearbyPlaces } from '../services/placesService';
import { getRoutes } from '../services/routeService';
import { saveCachedPlaces } from '../utils/storage';

const CATEGORIES = [
  { key: 'all', label: 'Todos', icon: 'apps-outline' },
  { key: 'restaurant', label: 'Restaurantes', icon: 'restaurant-outline' },
  { key: 'cafe', label: 'Cafés', icon: 'cafe-outline' },
  { key: 'pharmacy', label: 'Farmácias', icon: 'medkit-outline' },
  { key: 'park', label: 'Parques', icon: 'leaf-outline' },
  { key: 'supermarket', label: 'Mercados', icon: 'cart-outline' },
];

const ROUTE_COLORS = ['#4F46E5', '#F59E0B', '#10B981'];

export default function HomeScreen() {
  const routeParams = useRoute();
  const mapRef = useRef(null);

  const [location, setLocation] = useState(null);
  const [places, setPlaces] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [error, setError] = useState(null);

  // Rota
  const [routes, setRoutes] = useState([]);
  const [activeRouteIdx, setActiveRouteIdx] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeDestination, setRouteDestination] = useState(null);

  useEffect(() => {
    init();
  }, []);

  // Recebe lugar para rotear quando navegado da tela Lugares
  useEffect(() => {
    const place = routeParams.params?.routeToPlace;
    if (place && location) {
      setSelectedPlace(place);
      handleRoute(place);
    }
  }, [routeParams.params?.routeToPlace, location]);

  useEffect(() => {
    if (activeCategory === 'all') setFiltered(places);
    else setFiltered(places.filter(p => p.category === activeCategory));
  }, [activeCategory, places]);

  const init = async () => {
    try {
      setLoading(true);
      setError(null);
      const loc = await getLocation();
      setLocation(loc);
      loadPlaces(loc.latitude, loc.longitude);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPlaces = async (lat, lon) => {
    try {
      setLoadingPlaces(true);
      const nearby = await fetchNearbyPlaces(lat, lon, 2000);
      setPlaces(nearby);
      setFiltered(nearby);
      await saveCachedPlaces(nearby);
    } catch {
      // silent
    } finally {
      setLoadingPlaces(false);
    }
  };

  const handleRoute = async (place) => {
    if (!location) return;
    try {
      setRouteLoading(true);
      setRoutes([]);
      setRouteDestination(place);
      setActiveRouteIdx(0);

      const result = await getRoutes(
        location.latitude,
        location.longitude,
        place.lat,
        place.lon
      );
      setRoutes(result);

      // Ajusta o mapa para mostrar origem e destino
      mapRef.current?.fitToCoordinates(
        [
          { latitude: location.latitude, longitude: location.longitude },
          { latitude: place.lat, longitude: place.lon },
        ],
        { edgePadding: { top: 120, right: 60, bottom: 280, left: 60 }, animated: true }
      );
    } catch (err) {
      Alert.alert('Rota indisponível', err.message || 'Não foi possível calcular a rota.');
    } finally {
      setRouteLoading(false);
    }
  };

  const clearRoute = () => {
    setRoutes([]);
    setRouteDestination(null);
    setActiveRouteIdx(0);
    setSelectedPlace(null);
  };

  const openInMaps = (place) => {
    const url = `maps://?daddr=${place.lat},${place.lon}&dirflg=d`;
    const fallback = `https://maps.apple.com/?daddr=${place.lat},${place.lon}&dirflg=d`;
    Linking.openURL(url).catch(() => Linking.openURL(fallback));
  };

  const centerMap = () => {
    if (!location || !mapRef.current) return;
    mapRef.current.animateToRegion({
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.014,
      longitudeDelta: 0.014,
    }, 500);
  };

  const countFor = (key) =>
    key === 'all' ? places.length : places.filter(p => p.category === key).length;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Obtendo sua localização...</Text>
        <Text style={styles.loadingSubtext}>Certifique-se de ter o GPS ativado</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Ionicons name="location-outline" size={64} color="#EF4444" />
        <Text style={styles.errorTitle}>Localização indisponível</Text>
        <Text style={styles.errorMsg}>{error}</Text>
        <TouchableOpacity style={styles.btn} onPress={init}>
          <Ionicons name="refresh-outline" size={18} color="#FFF" />
          <Text style={styles.btnText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const activeRoute = routes[activeRouteIdx];

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.014,
          longitudeDelta: 0.014,
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        showsTraffic={false}
      >
        {/* Círculo de raio */}
        {!routes.length && (
          <Circle
            center={{ latitude: location.latitude, longitude: location.longitude }}
            radius={2000}
            fillColor="rgba(79,70,229,0.06)"
            strokeColor="rgba(79,70,229,0.2)"
            strokeWidth={1.5}
          />
        )}

        {/* Rotas alternativas (mais finas, cinza) */}
        {routes
          .filter((_, i) => i !== activeRouteIdx)
          .map((r) => (
            <Polyline
              key={`alt-${r.id}`}
              coordinates={r.coordinates}
              strokeColor="rgba(156,163,175,0.7)"
              strokeWidth={4}
              lineDashPattern={[8, 4]}
              tappable
              onPress={() => setActiveRouteIdx(r.id)}
            />
          ))}

        {/* Rota ativa (destaque) */}
        {activeRoute && (
          <>
            {/* Borda da rota */}
            <Polyline
              coordinates={activeRoute.coordinates}
              strokeColor="rgba(79,70,229,0.25)"
              strokeWidth={10}
            />
            {/* Rota principal */}
            <Polyline
              coordinates={activeRoute.coordinates}
              strokeColor="#4F46E5"
              strokeWidth={5}
            />
          </>
        )}

        {/* Marcador de destino da rota */}
        {routeDestination && (
          <Marker
            coordinate={{ latitude: routeDestination.lat, longitude: routeDestination.lon }}
            anchor={{ x: 0.5, y: 1 }}
          >
            <View style={styles.destMarker}>
              <Text style={styles.destEmoji}>{routeDestination.emoji}</Text>
              <View style={styles.destPin} />
            </View>
          </Marker>
        )}

        {/* Marcadores dos lugares (ocultados durante rota para não poluir) */}
        {!routes.length &&
          filtered.map(place => (
            <Marker
              key={place.id}
              coordinate={{ latitude: place.lat, longitude: place.lon }}
              onPress={() => { setSelectedPlace(place); setRoutes([]); }}
            >
              <View style={[styles.marker, { borderColor: place.color }]}>
                <Text style={styles.markerEmoji}>{place.emoji}</Text>
              </View>
            </Marker>
          ))}
      </MapView>

      {/* Filtros de categoria (oculto durante rota ativa) */}
      {!routes.length && (
        <View style={styles.filtersWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {CATEGORIES.map(cat => {
              const active = activeCategory === cat.key;
              const count = countFor(cat.key);
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setActiveCategory(cat.key)}
                >
                  <Ionicons name={cat.icon} size={13} color={active ? '#FFF' : '#4F46E5'} />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.label}</Text>
                  {count > 0 && (
                    <View style={[styles.chipBadge, active && styles.chipBadgeActive]}>
                      <Text style={[styles.chipBadgeText, active && styles.chipBadgeTextActive]}>{count}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Botões flutuantes */}
      <View style={styles.fab}>
        <TouchableOpacity style={styles.fabBtn} onPress={centerMap}>
          <Ionicons name="navigate" size={22} color="#4F46E5" />
        </TouchableOpacity>
        {!routes.length && (
          <TouchableOpacity style={styles.fabBtn} onPress={() => loadPlaces(location.latitude, location.longitude)}>
            <Ionicons name="refresh" size={20} color="#4F46E5" />
          </TouchableOpacity>
        )}
      </View>

      {/* Contador de lugares */}
      {!routes.length && (
        <View style={styles.counter}>
          {loadingPlaces ? (
            <>
              <ActivityIndicator size="small" color="#FFF" />
              <Text style={styles.counterText}> Buscando lugares...</Text>
            </>
          ) : (
            <Text style={styles.counterText}>
              {filtered.length} lugar{filtered.length !== 1 ? 'es' : ''} num raio de 2km
            </Text>
          )}
        </View>
      )}

      {/* PAINEL DE ROTA */}
      {(routes.length > 0 || routeLoading) && (
        <View style={styles.routePanel}>
          {routeLoading ? (
            <View style={styles.routeLoading}>
              <ActivityIndicator size="small" color="#4F46E5" />
              <Text style={styles.routeLoadingText}>Calculando rotas...</Text>
            </View>
          ) : (
            <>
              {/* Cabeçalho da rota */}
              <View style={styles.routeHeader}>
                <View style={styles.routeHeaderLeft}>
                  <Text style={styles.routeDestName} numberOfLines={1}>
                    {routeDestination?.emoji} {routeDestination?.name}
                  </Text>
                  <View style={styles.routeTrafficRow}>
                    <View style={[styles.trafficDot, { backgroundColor: activeRoute?.trafficColor }]} />
                    <Text style={[styles.trafficLabel, { color: activeRoute?.trafficColor }]}>
                      {activeRoute?.trafficLabel}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.closeRouteBtn} onPress={clearRoute}>
                  <Ionicons name="close" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Alternativas de rota */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.routeOptions}>
                {routes.map((r, i) => (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.routeOption, i === activeRouteIdx && styles.routeOptionActive]}
                    onPress={() => setActiveRouteIdx(i)}
                  >
                    <View style={styles.routeOptionTop}>
                      <Ionicons
                        name={i === 0 ? 'navigate' : 'git-branch-outline'}
                        size={14}
                        color={i === activeRouteIdx ? '#4F46E5' : '#6B7280'}
                      />
                      <Text style={[styles.routeLabel, i === activeRouteIdx && styles.routeLabelActive]}>
                        {r.label}
                      </Text>
                    </View>
                    <Text style={[styles.routeTime, i === activeRouteIdx && styles.routeTimeActive]}>
                      {r.durationText}
                    </Text>
                    <Text style={styles.routeDist}>{r.distanceText}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Botão abrir no Maps */}
              <TouchableOpacity
                style={styles.openMapsBtn}
                onPress={() => openInMaps(routeDestination)}
              >
                <Ionicons name="map" size={16} color="#FFF" />
                <Text style={styles.openMapsBtnText}>Abrir no Apple Maps (trânsito real)</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* POPUP do lugar selecionado (só quando sem rota ativa) */}
      {selectedPlace && !routes.length && !routeLoading && (
        <View style={styles.popup}>
          <View style={styles.popupRow}>
            <View style={[styles.popupIconBox, { backgroundColor: selectedPlace.color + '22' }]}>
              <Text style={styles.popupEmoji}>{selectedPlace.emoji}</Text>
            </View>
            <View style={styles.popupInfo}>
              <Text style={styles.popupName} numberOfLines={1}>{selectedPlace.name}</Text>
              <Text style={styles.popupMeta}>
                {selectedPlace.categoryLabel} • {selectedPlace.distance < 1000
                  ? `${selectedPlace.distance}m`
                  : `${(selectedPlace.distance / 1000).toFixed(1)}km`}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setSelectedPlace(null)}>
              <Ionicons name="close-circle-outline" size={26} color="#D1D5DB" />
            </TouchableOpacity>
          </View>
          {selectedPlace.tags?.opening_hours && (
            <Text style={styles.popupDetail}>⏰ {selectedPlace.tags.opening_hours}</Text>
          )}

          {/* Botão Como Chegar */}
          <TouchableOpacity
            style={styles.routeBtn}
            onPress={() => handleRoute(selectedPlace)}
          >
            <Ionicons name="navigate-circle" size={18} color="#FFF" />
            <Text style={styles.routeBtnText}>Como Chegar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 32 },
  loadingText: { marginTop: 16, fontSize: 16, fontWeight: '600', color: '#111827' },
  loadingSubtext: { marginTop: 6, fontSize: 13, color: '#9CA3AF' },
  errorTitle: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginTop: 16, textAlign: 'center' },
  errorMsg: { color: '#6B7280', textAlign: 'center', marginTop: 8, fontSize: 14 },
  btn: {
    marginTop: 24,
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
  },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  filtersWrap: { position: 'absolute', top: 14, left: 0, right: 0 },
  filters: { paddingHorizontal: 12, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
    gap: 5,
    flexShrink: 0,   // nunca comprime — tamanho sempre completo
  },
  chipActive: { backgroundColor: '#4F46E5' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  chipTextActive: { color: '#FFF' },
  chipBadge: {
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    paddingHorizontal: 8,   // espaço suficiente para "21", "37", etc.
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  chipBadgeText: { fontSize: 11, fontWeight: '700', color: '#4F46E5' },
  chipBadgeTextActive: { color: '#FFF' },
  fab: { position: 'absolute', right: 14, bottom: 170, gap: 10 },
  fabBtn: {
    width: 46, height: 46,
    backgroundColor: '#FFF',
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 4,
  },
  counter: {
    position: 'absolute',
    bottom: 120,
    alignSelf: 'center',
    backgroundColor: 'rgba(79,70,229,0.88)',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  marker: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 6,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  markerEmoji: { fontSize: 16 },
  destMarker: { alignItems: 'center' },
  destEmoji: { fontSize: 28 },
  destPin: { width: 3, height: 10, backgroundColor: '#4F46E5', borderRadius: 2 },

  // Popup lugar
  popup: {
    position: 'absolute',
    bottom: 74,
    left: 14,
    right: 14,
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
  },
  popupRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  popupIconBox: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  popupEmoji: { fontSize: 26 },
  popupInfo: { flex: 1 },
  popupName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  popupMeta: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  popupDetail: { fontSize: 12, color: '#6B7280', marginTop: 6 },
  routeBtn: {
    marginTop: 12,
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  routeBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

  // Painel de rota
  routePanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 12,
  },
  routeLoading: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 20, justifyContent: 'center' },
  routeLoadingText: { color: '#6B7280', fontSize: 15 },
  routeHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  routeHeaderLeft: { flex: 1 },
  routeDestName: { fontSize: 17, fontWeight: '700', color: '#111827' },
  routeTrafficRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  trafficDot: { width: 8, height: 8, borderRadius: 4 },
  trafficLabel: { fontSize: 13, fontWeight: '600' },
  closeRouteBtn: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  routeOptions: { gap: 10, paddingBottom: 4 },
  routeOption: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    minWidth: 130,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  routeOptionActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  routeOptionTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  routeLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  routeLabelActive: { color: '#4F46E5' },
  routeTime: { fontSize: 22, fontWeight: '800', color: '#374151' },
  routeTimeActive: { color: '#4F46E5' },
  routeDist: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  openMapsBtn: {
    marginTop: 14,
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  openMapsBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
});
