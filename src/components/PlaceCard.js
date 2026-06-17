import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function PlaceCard({ place, onPress }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 380;

  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress?.(place)} activeOpacity={0.7}>
      <View style={[styles.iconBox, { backgroundColor: place.color + '20' }]}>
        <Text style={styles.emoji}>{place.emoji}</Text>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, isSmall && styles.nameSmall]} numberOfLines={2}>
          {place.name}
        </Text>
        <View style={styles.meta}>
          <View style={[styles.badge, { backgroundColor: place.color + '18' }]}>
            <Text style={[styles.badgeText, { color: place.color }]}>{place.categoryLabel}</Text>
          </View>
          <View style={styles.distRow}>
            <Ionicons name="walk-outline" size={13} color="#9CA3AF" />
            <Text style={styles.dist}>
              {place.distance < 1000
                ? `${place.distance}m`
                : `${(place.distance / 1000).toFixed(1)}km`}
            </Text>
          </View>
        </View>
        {place.tags?.opening_hours && (
          <Text style={styles.hours} numberOfLines={1}>
            ⏰ {place.tags.opening_hours}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#D1D5DB" style={{ flexShrink: 0 }} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 72,
  },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  emoji: { fontSize: 24 },
  info: { flex: 1, marginRight: 4 },
  name: { fontSize: 15, fontWeight: '600', color: '#111827', lineHeight: 20 },
  nameSmall: { fontSize: 14 },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 8, flexWrap: 'wrap' },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dist: { fontSize: 13, color: '#9CA3AF' },
  hours: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
});
