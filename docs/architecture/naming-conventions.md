# Nomes

Este é o documento que vale para nomes.

## Arquivos

| Tipo | Formato | Exemplo |
|---|---|---|
| Service | `assunto.service.ts` | `cloud-access.service.ts` |
| Pedidos do painel | `assunto.ipc.ts` (o principal é `ipc.ts`) | `tv.ipc.ts` |
| Componente ou tela | `PascalCase.tsx` | `DeviceItem.tsx` |
| Hook | `useNome.ts` | `useAutoRefresh.ts` |
| Store | `assunto.store.ts` | `device.store.ts` |
| Interface ou enum | um por arquivo, com o nome dele | `LoginInput.ts`, `FanLevel.ts` |
| Constantes | `assunto.ts` | `tv.ts` |
| Teste | `nome.test.ts(x)`, em `test/` | `ac.service.test.ts` |

## Pastas

Minúsculas. Os grupos ficam no plural (`services`, `pages`, `components`), e os assuntos, no singular (`device`, `tray`, `window`).

## Identificadores

| O quê | Formato |
|---|---|
| Classes, interfaces, enums e itens de enum | `PascalCase` |
| Funções, variáveis e métodos | `camelCase` |
| Constantes | `UPPER_SNAKE_CASE` |

## Código

- TypeScript em tudo.
- Indentação de 4 espaços.
- Comentários e JSDoc em inglês. Textos que o usuário lê, em português.
