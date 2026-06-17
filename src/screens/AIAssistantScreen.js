import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getLocation, getAddressFromCoords } from '../services/locationService';
import { fetchNearbyPlaces } from '../services/placesService';
import { buildSystemPrompt, sendMessage } from '../services/aiService';
import { loadProfile, loadOpenAIKey, loadCachedPlaces } from '../utils/storage';

const SUGGESTIONS = [
  'Quero almoçar algo saudável perto daqui',
  'Tem farmácia aberta próxima?',
  'Onde posso tomar um café agora?',
  'Sugira atividades para este fim de tarde',
  'Qual restaurante você recomenda para jantar?',
];

export default function AIAssistantScreen({ navigation }) {
  const { height } = useWindowDimensions();
  // iPhones maiores (Pro Max) têm tela mais alta — ajusta offset do teclado
  const keyboardOffset = height > 844 ? 100 : 88;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextLoading, setContextLoading] = useState(true);
  const [context, setContext] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const flatListRef = useRef(null);

  useEffect(() => {
    loadContext();
  }, []);

  // Recarrega a chave sempre que o usuário voltar para esta tela
  useFocusEffect(
    useCallback(() => {
      loadOpenAIKey().then(key => {
        if (key) setApiKey(key);
      });
    }, [])
  );

  const loadContext = async () => {
    try {
      setContextLoading(true);
      const [key, profile, loc] = await Promise.all([
        loadOpenAIKey(),
        loadProfile(),
        getLocation().catch(() => null),
      ]);
      setApiKey(key);

      let places = [];
      let address = '';

      if (loc) {
        address = await getAddressFromCoords(loc.latitude, loc.longitude);
        const cached = await loadCachedPlaces();
        if (cached) {
          places = cached;
        } else {
          try {
            places = await fetchNearbyPlaces(loc.latitude, loc.longitude, 1500);
          } catch {
            // use empty places
          }
        }
      }

      setContext({ profile, location: loc, address, places });

      // Welcome message
      setMessages([{
        id: '0',
        role: 'assistant',
        content: `Olá${profile.name ? ', ' + profile.name : ''}! 👋 Sou o GeoAI, seu assistente local inteligente.\n\nEstou conectado à sua localização${address ? ' (' + address + ')' : ''} e encontrei **${places.length} lugares** próximos a você.\n\nComo posso ajudá-lo hoje?`,
      }]);
    } catch (err) {
      setMessages([{
        id: '0',
        role: 'assistant',
        content: 'Olá! Sou o GeoAI. Configure sua chave da API OpenAI no Perfil para começar a usar o assistente.',
      }]);
    } finally {
      setContextLoading(false);
    }
  };

  const sendUserMessage = useCallback(async (text) => {
    const msg = text.trim();
    if (!msg || loading) return;

    // Sempre lê a chave mais recente do storage antes de enviar
    const currentKey = apiKey || (await loadOpenAIKey());
    if (currentKey && currentKey !== apiKey) setApiKey(currentKey);

    if (!currentKey) {
      Alert.alert(
        'Chave API não configurada',
        'Configure sua chave da API OpenAI no Perfil para usar o assistente de IA.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Ir para Perfil', onPress: () => navigation.navigate('Perfil') },
        ]
      );
      return;
    }

    setInput('');

    const userMsg = { id: Date.now().toString(), role: 'user', content: msg };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);

    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const systemPrompt = context
        ? buildSystemPrompt(context.location, context.address, context.profile, context.places)
        : 'Você é GeoAI, um assistente de localização. Responda em português.';

      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...newMessages
          .filter(m => m.role !== 'system')
          .slice(-10)
          .map(m => ({ role: m.role, content: m.content })),
      ];

      const reply = await sendMessage(currentKey, apiMessages);

      setMessages(prev => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', content: reply },
      ]);
    } catch (err) {
      let errorMsg = 'Erro ao conectar com a IA. Verifique sua conexão.';
      if (err.message === 'API_KEY_MISSING') {
        errorMsg = 'Chave API não configurada. Vá em Perfil para configurar.';
      } else if (err.response?.status === 401) {
        errorMsg = 'Chave API inválida. Verifique no Perfil.';
      } else if (err.response?.status === 429) {
        errorMsg = 'Limite de requisições atingido. Aguarde um momento.';
      }
      setMessages(prev => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', content: errorMsg },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, loading, apiKey, context, navigation]);

  const clearChat = () => {
    Alert.alert('Limpar conversa', 'Deseja apagar todas as mensagens?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Limpar',
        style: 'destructive',
        onPress: () => {
          setMessages([{
            id: '0',
            role: 'assistant',
            content: 'Conversa reiniciada. Como posso ajudá-lo?',
          }]);
        },
      },
    ]);
  };

  if (contextLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Carregando contexto...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardOffset}
    >
      {/* Context bar */}
      <View style={styles.contextBar}>
        <View style={styles.contextDot} />
        <Text style={styles.contextText} numberOfLines={1}>
          {context?.location
            ? `📍 ${context.address || 'Localização detectada'} • ${context.places?.length || 0} lugares próximos`
            : '⚠️ Localização não disponível'}
        </Text>
        <TouchableOpacity onPress={clearChat}>
          <Ionicons name="trash-outline" size={18} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* No API key banner */}
      {!apiKey && (
        <TouchableOpacity style={styles.apiBanner} onPress={() => navigation.navigate('Perfil')}>
          <Ionicons name="key-outline" size={16} color="#92400E" />
          <Text style={styles.apiBannerText}>Configure sua chave OpenAI API no Perfil</Text>
          <Ionicons name="chevron-forward" size={16} color="#92400E" />
        </TouchableOpacity>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListFooterComponent={loading ? <TypingIndicator /> : null}
      />

      {/* Suggestions (only if 1 message = welcome) */}
      {messages.length <= 1 && !loading && (
        <View style={styles.suggestions}>
          <Text style={styles.suggestionsTitle}>Experimente perguntar:</Text>
          <ScrollHorizontal>
            {SUGGESTIONS.map((s, i) => (
              <TouchableOpacity
                key={i}
                style={styles.suggestionChip}
                onPress={() => sendUserMessage(s)}
              >
                <Text style={styles.suggestionText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </ScrollHorizontal>
        </View>
      )}

      {/* Input area */}
      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Pergunte sobre lugares próximos..."
          placeholderTextColor="#9CA3AF"
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={() => sendUserMessage(input)}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={() => sendUserMessage(input)}
          disabled={!input.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Ionicons name="send" size={18} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAI]}>
      {!isUser && (
        <View style={styles.avatar}>
          <Ionicons name="sparkles" size={15} color="#FFF" />
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
        <Text style={isUser ? styles.bubbleTextUser : styles.bubbleTextAI}>{message.content}</Text>
      </View>
      {isUser && (
        <View style={[styles.avatar, styles.avatarUser]}>
          <Ionicons name="person" size={15} color="#FFF" />
        </View>
      )}
    </View>
  );
}

function TypingIndicator() {
  return (
    <View style={[styles.msgRow, styles.msgRowAI]}>
      <View style={styles.avatar}>
        <Ionicons name="sparkles" size={15} color="#FFF" />
      </View>
      <View style={[styles.bubble, styles.bubbleAI]}>
        <Text style={{ color: '#9CA3AF', letterSpacing: 4, fontSize: 20 }}>•••</Text>
      </View>
    </View>
  );
}

function ScrollHorizontal({ children }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#6B7280' },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E7FF',
  },
  contextDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' },
  contextText: { flex: 1, fontSize: 12, color: '#4338CA', fontWeight: '500' },
  apiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  apiBannerText: { flex: 1, fontSize: 13, color: '#92400E', fontWeight: '500' },
  messagesList: { paddingVertical: 12, paddingHorizontal: 0, gap: 2 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', marginHorizontal: 14, marginVertical: 3, gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAI: { justifyContent: 'flex-start' },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarUser: { backgroundColor: '#7C3AED' },
  bubble: { maxWidth: '74%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleAI: {
    backgroundColor: '#FFF',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  bubbleUser: { backgroundColor: '#4F46E5', borderBottomRightRadius: 4 },
  bubbleTextAI: { color: '#111827', fontSize: 15, lineHeight: 22 },
  bubbleTextUser: { color: '#FFF', fontSize: 15, lineHeight: 22 },
  suggestions: { backgroundColor: '#FFF', paddingTop: 12, paddingBottom: 8, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  suggestionsTitle: { fontSize: 12, color: '#9CA3AF', fontWeight: '600', paddingHorizontal: 16, marginBottom: 8 },
  suggestionChip: {
    backgroundColor: '#EEF2FF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  suggestionText: { color: '#4338CA', fontSize: 13, fontWeight: '500' },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 15,
    color: '#111827',
    maxHeight: 110,
    minHeight: 44,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#C7D2FE' },
});
