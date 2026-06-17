import axios from 'axios';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

export function buildSystemPrompt(location, address, profile, places) {
  const placesList = places.length > 0
    ? places
        .slice(0, 25)
        .map(p => `- ${p.name} (${p.categoryLabel}) — ${p.distance}m${p.tags?.opening_hours ? ` · ${p.tags.opening_hours}` : ''}${p.tags?.phone ? ` · Tel: ${p.tags.phone}` : ''}`)
        .join('\n')
    : 'Nenhum lugar encontrado nas proximidades.';

  const budgetLabels = { baixo: 'Baixo (econômico)', medio: 'Médio', alto: 'Alto (premium)' };

  return `Você é GeoAI, um assistente inteligente de exploração urbana. Ajude o usuário a descobrir os melhores lugares perto dele com base em sua localização real e preferências.

**Localização atual do usuário:**
- Coordenadas: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}
- Endereço aproximado: ${address || 'Detectando...'}

**Perfil do usuário:**
- Nome: ${profile.name || 'Usuário'}
- Interesses: ${profile.interests?.join(', ') || 'Não informado'}
- Preferências alimentares: ${profile.foodPrefs?.join(', ') || 'Não informado'}
- Orçamento: ${budgetLabels[profile.budget] || 'Médio'}

**Lugares próximos em tempo real (raio de 1,5km):**
${placesList}

**Instruções:**
- Responda SEMPRE em português brasileiro
- Use os lugares listados acima para dar recomendações específicas e reais
- Mencione o nome exato dos lugares e a distância
- Seja conciso mas útil — máximo 200 palavras por resposta
- Se o usuário perguntar sobre algo não relacionado a localização, redirecione gentilmente`;
}

export async function sendMessage(apiKey, messages) {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('API_KEY_MISSING');
  }

  const response = await axios.post(
    OPENAI_URL,
    {
      model: 'gpt-4o-mini',
      messages,
      max_tokens: 400,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    }
  );

  return response.data.choices[0].message.content;
}
