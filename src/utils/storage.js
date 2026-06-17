import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  PROFILE: '@geoai:profile',
  OPENAI_KEY: '@geoai:openai_key',
  CACHED_PLACES: '@geoai:cached_places',
};

export async function saveProfile(profile) {
  await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export async function loadProfile() {
  const data = await AsyncStorage.getItem(KEYS.PROFILE);
  return data ? JSON.parse(data) : {
    name: '',
    interests: [],
    foodPrefs: [],
    budget: 'medio',
  };
}

export async function saveOpenAIKey(key) {
  await AsyncStorage.setItem(KEYS.OPENAI_KEY, key);
}

export async function loadOpenAIKey() {
  return await AsyncStorage.getItem(KEYS.OPENAI_KEY) || '';
}

export async function saveCachedPlaces(places) {
  await AsyncStorage.setItem(KEYS.CACHED_PLACES, JSON.stringify({ places, timestamp: Date.now() }));
}

export async function loadCachedPlaces() {
  const data = await AsyncStorage.getItem(KEYS.CACHED_PLACES);
  if (!data) return null;
  const parsed = JSON.parse(data);
  const ageMinutes = (Date.now() - parsed.timestamp) / 60000;
  if (ageMinutes > 10) return null;
  return parsed.places;
}
