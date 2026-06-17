# Guia de Contribuição — GeoExplorer AI

## Padrão de Branches

| Prefixo | Uso | Exemplo |
|---|---|---|
| `feature/` | Novas telas ou funcionalidades | `feature/tela-favoritos` |
| `fix/` | Correção de bugs | `fix/mapa-nao-carrega` |
| `hotfix/` | Correção crítica em produção | `hotfix/crash-ao-abrir` |
| `chore/` | Atualização de deps, config | `chore/atualiza-expo-54` |
| `ci/` | Mudanças em pipelines | `ci/adiciona-eas-submit` |
| `release/` | Preparação de release | `release/v1.1.0` |

## Conventional Commits

```
feat:     nova funcionalidade ou tela
fix:      correção de bug
ci:       mudança de pipeline CI/CD
build:    mudança de build (eas.json, app.json)
docs:     documentação
style:    formatação, sem mudança de lógica
refactor: refatoração sem nova feature ou fix
test:     testes
chore:    tarefas técnicas, deps
```

**Exemplos:**
```
feat: adiciona tela de favoritos com persistência local
fix: corrige crash ao negar permissão de localização
chore: atualiza expo-location para 19.0.8
ci: adiciona step de EAS submit no workflow de produção
```

## Fluxo de Desenvolvimento

```
1. Crie sua branch a partir de develop
   git checkout develop && git pull origin develop
   git checkout -b feature/minha-feature

2. Desenvolva e teste no simulador/emulador
   npm start

3. Commit seguindo Conventional Commits
   git commit -m "feat: descrição clara da mudança"

4. Abra Pull Request para develop
   - CI roda automaticamente (lint + testes)
   - Mínimo 1 aprovação necessária

5. Após merge em develop:
   - EAS Build development é acionado automaticamente
   - Build disponível para desenvolvedores

6. Para promover a staging:
   - PR develop → staging (mínimo 1 aprovação)
   - EAS Build preview → distribuído para QA

7. Para produção:
   - PR staging → master (mínimo 2 aprovações)
   - Acionar Version Bump via GitHub Actions
   - Tag gerada → EAS Build production + Submit automático
```

## Checklist antes de abrir PR

- [ ] App roda sem erros no simulador iOS e emulador Android
- [ ] Permissão de localização testada (conceder e negar)
- [ ] Funcionalidade testada sem conexão com internet
- [ ] Nenhum `console.log` de debug esquecido
- [ ] Nenhuma chave de API ou secret no código
