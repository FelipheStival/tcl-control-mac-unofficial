# Arquitetura do tcl-control-mac

> Estrutura planejada. O código ainda será escrito.

## Linguagem

O projeto usa **TypeScript** em todo o código: `.ts` nos processos principal e `preload`, `.tsx` na interface em React.

## Estrutura de pastas

```
tcl-control-mac/
├── assets/                    imagem do ícone
├── docs/
│   └── ARCHITECTURE.md
├── src/
│   ├── main/                  processo principal (segundo plano)
│   │   ├── main.ts            liga o app
│   │   ├── tray/
│   │   │   └── tray.ts        ícone e menu da barra de menu
│   │   ├── window/
│   │   │   └── window.ts      janela do painel
│   │   ├── ipc/
│   │   │   └── ipc.ts         atende os pedidos do painel
│   │   └── services/
│   │       ├── storage.service.ts  arquivo criptografado
│   │       ├── session.service.ts  guarda o token
│   │       ├── aws/                tudo que fala com a Amazon
│   │       │   └── aws.service.ts   chave temporária e assinatura
│   │       ├── http/
│   │       │   └── http.service.ts  pedidos HTTP com JSON
│   │       ├── tcl/                tudo que fala com a TCL
│   │           ├── auth.service.ts    login
│   │           └── cloud.service.ts   endereços e tokens da nuvem
│   │       └── device/             o que se faz com cada aparelho
│   │           ├── ac.service.ts      lista, lê e comanda o ar (nuvem)
│   │           └── tv.service.ts      acha, pareia e comanda a TV (rede local)
│   ├── preload/
│   │   └── preload.ts         ponte (window.ac)
│   ├── renderer/              interface do painel (React)
│   │   ├── index.html
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── pages/             telas: Login, Devices, Control
│   │   ├── components/        peças: temperatura, modo
│   │   ├── hooks/             lógica do React
│   │   ├── stores/            estado entre telas (Zustand)
│   │   └── styles/            CSS
│   └── shared/
│       ├── constants/         valores usados pelos dois lados
│       └── interfaces/        tipos TypeScript usados pelos dois lados
├── test/
├── package.json
├── tsconfig.json              configuração do TypeScript
└── README.md
```

## Caminho de um comando

```
renderer → preload → ipc.ts → services → nuvem da TCL → ar-condicionado
```

## Regras

- `renderer/` nunca importa nada de `main/`. Os pedidos passam pelo `preload`.
- `shared/` não tem segredo nem acesso à internet.
- O que precisa funcionar com o painel fechado fica em `main/`.
- Cada interface fica no seu próprio arquivo, com o mesmo nome dela (`LoginInput.ts`).
- Service é um trabalho reaproveitável, com ou sem requisição.
- Todo service fica em `main/services/` (os da TCL em `services/tcl/`) com o nome `assunto.service.ts`.
- Todo service é uma classe (`AuthService`), com a classe e cada método documentados em JSDoc (`/** ... */`), em inglês.

## Dados do usuário

Ficam fora do projeto, na pasta de dados do app:

```
~/Library/Application Support/tcl-control-mac/
└── files/
    └── session.bin        sessão criptografada
```
