# Arquitetura do tcl-control-mac

App de barra de menu para controlar, a partir do Mac, ar-condicionado TCL (pela nuvem) e Google TV (pela rede local).

## Linguagem

O projeto usa **TypeScript** em todo o código: `.ts` nos processos principal e `preload`, `.tsx` na interface em React.

## Os três processos

| Parte | O que faz |
|---|---|
| `main` | Fica em segundo plano: ícone, janela, rede e arquivos. Guarda o token e os certificados |
| `preload` | A ponte: expõe `window.ac` e `window.tv`, só com os pedidos conhecidos |
| `renderer` | O painel em React. Não acessa rede nem arquivos |

## Estrutura de pastas

```
tcl-control-mac/
├── assets/                     ícone da barra de menu
├── docs/
├── src/
│   ├── main/
│   │   ├── main.ts             liga o app e monta os services
│   │   ├── tray/tray.ts        ícone e menu da barra de menu
│   │   ├── window/window.ts    janela do painel
│   │   ├── ipc/
│   │   │   ├── ipc.ts          pedidos da conta e do ar
│   │   │   └── tv.ipc.ts       pedidos da TV
│   │   └── services/
│   │       ├── account.service.ts      entrar e sair da conta
│   │       ├── session.service.ts      guarda o token
│   │       ├── storage.service.ts      arquivo criptografado
│   │       ├── device/                 o que se faz com cada aparelho
│   │       │   ├── ac.service.ts           lista, lê e comanda o ar (nuvem)
│   │       │   ├── device-list.service.ts  os ares escolhidos pelo usuário
│   │       │   └── tv.service.ts           acha, pareia e comanda a TV (rede local)
│   │       ├── tcl/                    a conta TCL
│   │       │   ├── auth.service.ts         login
│   │       │   ├── cloud.service.ts        endereços e tokens da nuvem
│   │       │   └── cloud-access.service.ts reaproveita o acesso e tenta de novo
│   │       ├── aws/aws.service.ts      chave temporária e assinatura
│   │       └── http/http.service.ts    pedidos HTTP com JSON
│   ├── preload/preload.ts
│   ├── renderer/
│   │   ├── main.tsx, App.tsx   entrada e troca de telas
│   │   ├── pages/              Login, Devices, AddDevice, Control, TvRemote
│   │   ├── components/         peças reaproveitadas pelas telas
│   │   ├── hooks/              lógica do React
│   │   ├── stores/             estado entre telas (Zustand)
│   │   ├── interfaces/         tipos usados só pelo painel
│   │   ├── enums/              opções usadas só pelo painel
│   │   └── styles/             CSS
│   └── shared/
│       ├── constants/          valores e nomes de canais
│       ├── enums/              opções com nome: modo, ventilação
│       └── interfaces/         tipos dos dados do app
└── test/
```

## Caminho de um comando

```
ar:  tela → window.ac → ipc.ts    → services → nuvem da TCL (AWS IoT) → ar-condicionado
TV:  tela → window.tv → tv.ipc.ts → tv.service → TV (mesmo Wi-Fi)
```

## Regras

- `renderer/` nunca importa nada de `main/`. Os pedidos passam pelo `preload`.
- `shared/` não importa de `main/`, `preload/` ou `renderer/`, nem usa React ou Electron. O teste `test/architecture.test.ts` confere isso.
- Tipo usado só pelo painel (propriedades de componente, estado de store) fica em `renderer/interfaces/`.
- O `ipc` não decide nada: recebe o pedido, chama um service e traduz o erro para o painel.
- O que precisa funcionar com o painel fechado fica em `main/`.
- Cada interface e cada enum ficam no próprio arquivo, com o mesmo nome (`LoginInput.ts`, `FanLevel.ts`).
- Service é um trabalho reaproveitável, com ou sem requisição.
- Todo service fica em `main/services/` com o nome `assunto.service.ts`.
- Todo service é uma classe, com a classe e cada método documentados em JSDoc (`/** ... */`), em inglês.
- A indentação é de 4 espaços.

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
