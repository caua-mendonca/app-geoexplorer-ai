import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { saveProfile, loadProfile, saveOpenAIKey, loadOpenAIKey } from '../utils/storage';

const INTERESTS = ['Gastronomia', 'Cultura', 'Lazer', 'Compras', 'Esportes', 'Saúde', 'Educação', 'Entretenimento'];
const FOOD_PREFS = ['Vegetariano', 'Vegano', 'Sem glúten', 'Sem lactose', 'Halal', 'Frutos do mar', 'Carnes', 'Fast food'];
const BUDGETS = [
  { key: 'baixo', label: 'Econômico', icon: '💰', desc: 'Prefiro opções baratas' },
  { key: 'medio', label: 'Médio', icon: '💳', desc: 'Preço razoável' },
  { key: 'alto', label: 'Premium', icon: '💎', desc: 'Não me importo com preço' },
];

export default function ProfileScreen() {
  const [name, setName] = useState('');
  const [interests, setInterests] = useState([]);
  const [foodPrefs, setFoodPrefs] = useState([]);
  const [budget, setBudget] = useState('medio');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [profile, key] = await Promise.all([loadProfile(), loadOpenAIKey()]);
    setName(profile.name || '');
    setInterests(profile.interests || []);
    setFoodPrefs(profile.foodPrefs || []);
    setBudget(profile.budget || 'medio');
    setApiKey(key || '');
  };

  const toggle = (list, setter, value) => {
    setter(prev =>
      prev.includes(value) ? prev.filter(x => x !== value) : [...prev, value]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        saveProfile({ name, interests, foodPrefs, budget }),
        saveOpenAIKey(apiKey.trim()),
      ]);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      Alert.alert('Salvo!', 'Suas preferências foram salvas com sucesso. O assistente IA usará essas informações para personalizar suas recomendações.');
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Header card */}
        <View style={styles.headerCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarEmoji}>{name ? name[0].toUpperCase() : '?'}</Text>
          </View>
          <View>
            <Text style={styles.headerName}>{name || 'Meu Perfil'}</Text>
            <Text style={styles.headerSub}>Configure suas preferências para a IA</Text>
          </View>
        </View>

        {/* Name */}
        <Section title="Identificação" icon="person-outline">
          <Text style={styles.label}>Seu nome</Text>
          <TextInput
            style={styles.textInput}
            value={name}
            onChangeText={setName}
            placeholder="Como você quer ser chamado?"
            placeholderTextColor="#9CA3AF"
          />
        </Section>

        {/* API Key */}
        <Section title="Chave OpenAI API" icon="key-outline">
          <Text style={styles.labelDesc}>
            Necessária para o assistente de IA funcionar. Obtenha em{' '}
            <Text style={styles.link} onPress={() => Linking.openURL('https://platform.openai.com/api-keys')}>
              platform.openai.com
            </Text>
          </Text>
          <View style={styles.keyRow}>
            <TextInput
              style={[styles.textInput, { flex: 1 }]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="sk-..."
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showKey}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowKey(v => !v)}>
              <Ionicons name={showKey ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>
          {apiKey.startsWith('sk-') && (
            <View style={styles.keyValid}>
              <Ionicons name="checkmark-circle" size={15} color="#10B981" />
              <Text style={styles.keyValidText}>Chave válida</Text>
            </View>
          )}
        </Section>

        {/* Budget */}
        <Section title="Orçamento" icon="wallet-outline">
          <View style={styles.budgetRow}>
            {BUDGETS.map(b => (
              <TouchableOpacity
                key={b.key}
                style={[styles.budgetCard, budget === b.key && styles.budgetCardActive]}
                onPress={() => setBudget(b.key)}
              >
                <Text style={styles.budgetEmoji}>{b.icon}</Text>
                <Text style={[styles.budgetLabel, budget === b.key && styles.budgetLabelActive]}>{b.label}</Text>
                <Text style={styles.budgetDesc}>{b.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        {/* Interests */}
        <Section title="Interesses" icon="heart-outline">
          <Text style={styles.labelDesc}>O assistente usará isso para personalizar recomendações.</Text>
          <View style={styles.tagsGrid}>
            {INTERESTS.map(item => {
              const active = interests.includes(item);
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.tag, active && styles.tagActive]}
                  onPress={() => toggle(interests, setInterests, item)}
                >
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>{item}</Text>
                  {active && <Ionicons name="checkmark" size={12} color="#FFF" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        {/* Food Preferences */}
        <Section title="Preferências alimentares" icon="restaurant-outline">
          <Text style={styles.labelDesc}>Informe restrições ou preferências gastronômicas.</Text>
          <View style={styles.tagsGrid}>
            {FOOD_PREFS.map(item => {
              const active = foodPrefs.includes(item);
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.tag, active && styles.tagActive]}
                  onPress={() => toggle(foodPrefs, setFoodPrefs, item)}
                >
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>{item}</Text>
                  {active && <Ionicons name="checkmark" size={12} color="#FFF" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        {/* Save button */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Ionicons name={saved ? 'checkmark-circle' : 'save-outline'} size={20} color="#FFF" />
          <Text style={styles.saveBtnText}>{saving ? 'Salvando...' : saved ? 'Salvo!' : 'Salvar Perfil'}</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          GeoExplorer AI • Dados armazenados localmente no dispositivo
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, icon, children }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={18} color="#4F46E5" />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { paddingBottom: 40 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    padding: 24,
    gap: 16,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEmoji: { fontSize: 26, color: '#FFF', fontWeight: 'bold' },
  headerName: { fontSize: 20, fontWeight: 'bold', color: '#FFF' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  section: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  label: { fontSize: 13, color: '#6B7280', fontWeight: '500', marginBottom: 6 },
  labelDesc: { fontSize: 13, color: '#9CA3AF', marginBottom: 12, lineHeight: 18 },
  link: { color: '#4F46E5', textDecorationLine: 'underline' },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#111827',
  },
  keyRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  eyeBtn: {
    width: 46,
    height: 46,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyValid: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  keyValidText: { fontSize: 12, color: '#10B981', fontWeight: '600' },
  budgetRow: { flexDirection: 'row', gap: 10 },
  budgetCard: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  budgetCardActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  budgetEmoji: { fontSize: 22 },
  budgetLabel: { fontSize: 13, fontWeight: '700', color: '#374151', marginTop: 4 },
  budgetLabelActive: { color: '#4F46E5' },
  budgetDesc: { fontSize: 10, color: '#9CA3AF', textAlign: 'center', marginTop: 3 },
  tagsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  tagActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  tagText: { fontSize: 13, fontWeight: '500', color: '#374151' },
  tagTextActive: { color: '#FFF' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 14,
    paddingVertical: 16,
    gap: 10,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  footer: { textAlign: 'center', color: '#D1D5DB', fontSize: 12, marginTop: 24, marginHorizontal: 16 },
});
