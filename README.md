# GeoExplorer AI

[![CI](https://github.com/caua-mendonca/app-geoexplorer-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/caua-mendonca/app-geoexplorer-ai/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.0.0-blue)](package.json)
[![Platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey)](app.json)
[![Expo](https://img.shields.io/badge/expo-~54.0.0-000020?logo=expo)](package.json)

Assistente inteligente de exploração urbana que usa geolocalização em tempo real e IA para recomendar lugares próximos com base no perfil e preferências do usuário.

## Stack

| Item | Versão |
|---|---|
| Expo | ~54.0.0 |
| React Native | 0.81.5 |
| React | 19.1.0 |
| Node (recomendado) | 20.x LTS |
| iOS mínimo | 15.1 |
| Android mínimo | SDK 23 (Android 6.0) |

**Dependências principais:** `expo-location`, `react-native-maps`, `@react-navigation/bottom-tabs`, `axios`

## Estrutura do Projeto

```
app-geoexplorer-ai/
├── src/
│   ├── components/        # Componentes reutilizáveis (PlaceCard, ChatBubble)
│   ├── navigation/        # Configuração de rotas (AppNavigator)
│   ├── screens/           # Telas do app (Home, NearbyPlaces, AIAssistant, Profile)
│   ├── services/          # Lógica de negócio (ai, location, places, route)
│   └── utils/             # Helpers (storage)
├── App.js                 # Entry point
├── app.json               # Configuração Expo
└── .github/workflows/     # Pipelines de CI/CD
```

## Branches

| Branch | Propósito | CI/CD |
|---|---|---|
| `master` | Produção — App Store + Play Store | EAS Build production + Submit |
| `staging` | Homologação — TestFlight + Firebase | EAS Build preview |
| `develop` | Desenvolvimento ativo | EAS Build development |

## Pré-requisitos

- [Node.js 20 LTS](https://nodejs.org)
- [Expo CLI](https://docs.expo.dev/get-started/installation/): `npm install -g expo-cli`
- [EAS CLI](https://docs.expo.dev/eas/): `npm install -g eas-cli`
- Android Studio (emulador Android) ou Xcode 15+ (simulador iOS)
- Conta [Expo](https://expo.dev) (gratuita)

## Configuração do Ambiente

```bash
# 1. Clonar o repositório
git clone https://github.com/caua-mendonca/app-geoexplorer-ai.git
cd app-geoexplorer-ai

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Edite .env com seus valores

# 4. Login no Expo (necessário para EAS)
eas login
```

## Rodando o App

```bash
# Expo Go (desenvolvimento rápido — não precisa de build nativo)
npm start

# Simulador iOS
npm run ios

# Emulador Android
npm run android
```

## Build com EAS

```bash
# Build de desenvolvimento
eas build --profile development --platform all

# Build de preview (staging)
eas build --profile preview --platform all

# Build de produção
eas build --profile production --platform all
```

## Variáveis de Ambiente

| Variável | Descrição | Onde usar |
|---|---|---|
| `EXPO_TOKEN` | Token EAS para CI/CD | GitHub Secrets |

> A chave da API OpenAI é inserida pelo usuário diretamente no app — não é uma variável de build.

## Fluxo de Build e Distribuição

```
feature/* → develop  →  CI (lint + testes)
                         EAS Build development

develop → staging    →  CI + EAS Build preview
                         Distribuição para QA

staging → master     →  EAS Build production
   (tag v*.*.*)          EAS Submit → App Store + Play Store
```

## Contribuição

Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para padrões de branches, commits e processo de review.

## Changelog

Consulte [CHANGELOG.md](CHANGELOG.md) para histórico de versões.
