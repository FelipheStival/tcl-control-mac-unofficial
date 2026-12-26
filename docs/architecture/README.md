# Referência de arquitetura

App de barra de menu para controlar, a partir do Mac, ar-condicionado TCL (pela nuvem) e Google TV (pela rede local). Feito com Electron, React e TypeScript.

## Donos e acessos

- **main** (`src/main`, Node.js): ícone, janela, rede e arquivos. É o único que guarda token e certificados, e continua rodando com o painel fechado.
- **preload** (`src/preload`): a ponte. Expõe `window.ac` e `window.tv`, só com os pedidos conhecidos, sem regra nenhuma.
- **renderer** (`src/renderer`, React): o painel. Não acessa rede nem arquivos e nunca recebe o token.
- **shared** (`src/shared`): tipos, enums e constantes que os processos usam para se entender.

## Modelo

```
┌──────────────────────── main ────────────────────────┐
│ main.ts · tray/ · window/                            │
│ ipc/  ──►  services/  ──►  nuvem da TCL e AWS IoT    │
│                       ──►  Google TV (mesmo Wi-Fi)   │
│                       ──►  arquivos criptografados   │
└───────────▲──────────────────────────────────────────┘
            │ IPC pelo contextBridge (preload/)
┌───────────▼───────────── renderer ───────────────────┐
│ pages/ · components/ · hooks/ · stores/              │
└──────────────────────────────────────────────────────┘
```

Caminho de um comando:

```
ar:  tela → window.ac → ipc.ts    → services → nuvem da TCL (AWS IoT) → ar-condicionado
TV:  tela → window.tv → tv.ipc.ts → tv.service → TV
```

| Camada | Pasta | Pode depender de |
|---|---|---|
| Principal | `src/main` | `shared`, Node.js, Electron, bibliotecas |
| Ponte | `src/preload` | `shared`, Electron |
| Painel | `src/renderer` | `shared`, React, Zustand, Lucide |
| Compartilhada | `src/shared` | nada além dela mesma |

## Invariantes

| Código | Regra | Quem confere |
|---|---|---|
| INV-01 | `shared/` não importa de `main/`, `preload/` ou `renderer/`, nem usa React ou Electron | `test/architecture.test.ts` |
| INV-02 | `renderer/` nunca importa de `main/`: os pedidos passam pelo `preload` | revisão |
| INV-03 | O `preload` só carrega o `electron` e o que é de `shared/` | revisão |
| INV-04 | O token, os certificados e a chave da Amazon não saem do `main` | revisão |
| INV-05 | O `ipc` não decide nada: recebe o pedido, chama um service e traduz o erro | revisão |

## O que evitar

- Criar um canal de IPC sem o nome em `shared/constants/ipc.ts`.
- Colocar regra de negócio no `ipc`, no `preload` ou em um componente.
- Gravar arquivo sem passar pelo `StorageService`.
- Mostrar ao usuário a mensagem crua de uma biblioteca ou de um servidor.

## Dados do usuário

Ficam fora do projeto, criptografados pelo `safeStorage` do Electron:

```
~/Library/Application Support/tcl-control-mac/
└── files/
    ├── session.bin    usuário e token da TCL (a senha não é guardada)
    ├── devices.bin    ares da lista
    ├── tvs.bin        TVs da lista
    └── tv.bin         certificados das TVs pareadas
```

## Mapa

[Processo principal](main-process.md) · [Painel](renderer.md) · [Camada compartilhada](shared-layer.md) · [Nomes](naming-conventions.md)
