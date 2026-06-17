import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocation, getAddressFromCoords } from '../services/locationService';
import { fetchNearbyPlaces, getCategoryInfo } from '../services/placesService';
import { saveCachedPlaces, loadCachedPlaces } from '../utils/storage';
import PlaceCard from '../components/PlaceCard';

const CATEGORIES = [
  { key: 'all', label: 'Todos', icon: 'apps-outline' },
  { key: 'restaurant', label: 'Restaurantes', icon: 'restaurant-outline' },
  { key: 'cafe', label: 'Cafés', icon: 'cafe-outline' },
  { key: 'fast_food', label: 'Fast Food', icon: 'fast-food-outline' },
  { key: 'pharmacy', label: 'Farmácias', icon: 'medkit-outline' },
  { key: 'park', label: 'Parques', icon: 'leaf-outline' },
  { key: 'supermarket', label: 'Mercados', icon: 'cart-outline' },
  { key: 'bank', label: 'Bancos', icon: 'card-outline' },
  { key: 'bar', label: 'Bares', icon: 'beer-outline' },
];

// Componente fora do NearbyPlacesScreen — sem hook condicional
function ChipRow({ categories, activeCategory, places, onSelect }) {
  const countFor = (key) =>
    key === 'all' ? places.length : places.filter(p => p.category === key).length;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.catScroll}
      contentContainerStyle={styles.catContent}
    >
      {categories.map(cat => {
        const active = activeCategory === cat.key;
        const count = countFor(cat.key);
        if (count === 0 && cat.key !== 'all') return null;
        return (
          <TouchableOpacity
            key={cat.key}
            style={[styles.catChip, active && styles.catChipActive]}
            onPress={() => onSelect(cat.key)}
          >
            <Ionicons name={cat.icon} size={15} color={active ? '#FFF' : '#4F46E5'} />
            <Text style={[styles.catText, active && styles.catTextActive]}>{cat.label}</Text>
            <View style={[styles.catBadge, active && styles.catBadgeActive]}>
              <Text style={[styles.catCount, active && styles.catCountActive]}>{count}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function NearbyPlacesScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [places, setPlaces] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeCategory === 'all') setFiltered(places);
    else setFiltered(places.filter(p => p.category === activeCategory));
  }, [activeCategory, places]);

  const loadData = async (forceRefresh = false) => {
    try {
      const loc = await getLocation();
      setLocation(loc);
      // Busca endereço legível em paralelo
      getAddressFromCoords(loc.latitude, loc.longitude).then(setAddress);

      if (!forceRefresh) {
        const cached = await loadCachedPlaces();
        if (cached) {
          setPlaces(cached);
          setFiltered(cached);
          setLoading(false);
          return;
        }
      }

      const nearby = await fetchNearbyPlaces(loc.latitude, loc.longitude, 1500);
      setPlaces(nearby);
      setFiltered(nearby);
      await saveCachedPlaces(nearby);
    } catch (err) {
      Alert.alert('Erro', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData(true);
  }, []);

  const countFor = (key) => key === 'all' ? places.length : places.filter(p => p.category === key).length;

  // useMemo antes de qualquer early return — sem violar Rules of Hooks
  const chipRowElement = useMemo(() => (
    <ChipRow
      categories={CATEGORIES}
      activeCategory={activeCategory}
      places={places}
      onSelect={setActiveCategory}
    />
  ), [activeCategory, places]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Buscando lugares próximos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header info — endereço legível */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="location" size={15} color="#4F46E5" />
          <Text style={styles.headerText} numberOfLines={1}>
            {address || (location
              ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
              : 'Obtendo localização...')}
          </Text>
        </View>
        <View style={styles.headerBadge}>
          <Text style={styles.headerCount}>{places.length} lugares</Text>
        </View>
      </View>

      {/* Chips + Lista juntos no FlatList — evita o gap entre eles */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        style={styles.list}
        renderItem={({ item }) => (
          <PlaceCard place={item} onPress={setSelectedPlace} />
        )}
        ListHeaderComponent={chipRowElement}
        stickyHeaderIndices={[0]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📍</Text>
            <Text style={styles.emptyTitle}>Nenhum lugar encontrado</Text>
            <Text style={styles.emptyMsg}>
              {activeCategory !== 'all'
                ? 'Nenhum lugar desta categoria próximo a você.'
                : 'Não encontramos lugares próximos. Tente em uma área diferente.'}
            </Text>
            {activeCategory !== 'all' && (
              <TouchableOpacity style={styles.clearFilter} onPress={() => setActiveCategory('all')}>
                <Text style={styles.clearFilterText}>Ver todos os lugares</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        contentContainerStyle={styles.listContent}
      />

      {/* Place detail modal */}
      <Modal
        visible={!!selectedPlace}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlace(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedPlace(null)}
        >
          {selectedPlace && (
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <View style={[styles.modalIconBox, { backgroundColor: selectedPlace.color + '22' }]}>
                  <Text style={styles.modalEmoji}>{selectedPlace.emoji}</Text>
                </View>
                <View style={styles.modalTitleBox}>
                  <Text style={styles.modalName}>{selectedPlace.name}</Text>
                  <View style={[styles.modalBadge, { backgroundColor: selectedPlace.color + '22' }]}>
                    <Text style={[styles.modalBadgeText, { color: selectedPlace.color }]}>
                      {selectedPlace.categoryLabel}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.modalDetails}>
                <DetailRow icon="walk-outline" label="Distância" value={
                  selectedPlace.distance < 1000
                    ? `${selectedPlace.distance} metros`
                    : `${(selectedPlace.distance / 1000).toFixed(2)} km`
                } />
                {selectedPlace.tags?.opening_hours && (
                  <DetailRow icon="time-outline" label="Horário" value={selectedPlace.tags.opening_hours} />
                )}
                {selectedPlace.tags?.phone && (
                  <DetailRow icon="call-outline" label="Telefone" value={selectedPlace.tags.phone} />
                )}
                {selectedPlace.tags?.website && (
                  <DetailRow icon="globe-outline" label="Website" value={selectedPlace.tags.website} />
                )}
                {selectedPlace.tags?.cuisine && (
                  <DetailRow icon="restaurant-outline" label="Cozinha" value={selectedPlace.tags.cuisine} />
                )}
                {selectedPlace.tags?.['addr:street'] && (
                  <DetailRow icon="location-outline" label="Endereço" value={
                    [selectedPlace.tags['addr:street'], selectedPlace.tags['addr:housenumber']].filter(Boolean).join(', ')
                  } />
                )}
              </View>

              {/* Como Chegar — vai para o mapa e calcula a rota */}
              <TouchableOpacity
                style={styles.routeBtn}
                onPress={() => {
                  setSelectedPlace(null);
                  navigation.navigate('Mapa', { routeToPlace: selectedPlace });
                }}
              >
                <Ionicons name="navigate-circle" size={18} color="#FFF" />
                <Text style={styles.routeBtnText}>Como Chegar</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedPlace(null)}>
                <Text style={styles.closeBtnText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={18} color="#6B7280" style={styles.detailIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  list: { flex: 1 },
  listContent: { flexGrow: 1, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  loadingText: { marginTop: 14, color: '#6B7280', fontSize: 15 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E7FF',
  },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  headerText: { flex: 1, fontSize: 13, color: '#4338CA', fontWeight: '500' },
  headerBadge: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  headerCount: { fontSize: 12, color: '#FFF', fontWeight: '700' },
  catScroll: {
    backgroundColor: '#FFF',
    height: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  catContent: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
    gap: 6,
    flexShrink: 0,   // nunca comprime — garante tamanho completo sempre
  },
  catChipActive: { backgroundColor: '#4F46E5' },
  catText: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  catTextActive: { color: '#FFF' },
  catBadge: {
    backgroundColor: '#E0E7FF',
    borderRadius: 10,
    paddingHorizontal: 8,   // mais espaço horizontal para números grandes
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  catCount: { fontSize: 11, fontWeight: '700', color: '#4F46E5' },
  catCountActive: { color: '#FFF' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, minHeight: 300 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginTop: 16 },
  emptyMsg: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 8 },
  clearFilter: { marginTop: 20, backgroundColor: '#4F46E5', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  clearFilterText: { color: '#FFF', fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 34,
  },
  modalHandle: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  modalIconBox: { width: 64, height: 64, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  modalEmoji: { fontSize: 32 },
  modalTitleBox: { flex: 1 },
  modalName: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  modalBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', marginTop: 6 },
  modalBadgeText: { fontSize: 12, fontWeight: '700' },
  modalDetails: { gap: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  detailIcon: { marginTop: 2 },
  detailLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  detailValue: { fontSize: 14, color: '#111827', fontWeight: '500', marginTop: 1 },
  routeBtn: {
    marginTop: 20,
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  routeBtnText: { fontSize: 15, fontWeight: '700', color: '#FFF' },
  closeBtn: {
    marginTop: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeBtnText: { fontSize: 15, fontWeight: '600', color: '#374151' },
});
