# Arquitetura do tcl-control-mac

> Estrutura planejada. O código ainda será escrito.

## Estrutura de pastas

```
tcl-control-mac/
├── assets/                    imagem do ícone
├── docs/
│   └── ARCHITECTURE.md
├── src/
│   ├── main/                  processo principal (segundo plano)
│   │   ├── main.js            liga o app
│   │   ├── tray.js            ícone e menu da barra de menu
│   │   ├── window.js          janela do painel
│   │   ├── ipc.js             atende os pedidos do painel
│   │   ├── jobs.js            tarefas periódicas
│   │   └── services/
│   │       ├── SessionService.js
│   │       ├── DeviceService.js
│   │       └── tcl/
│   │           ├── auth.js    login e chave temporária
│   │           ├── shadow.js  lê e envia comandos
│   │           └── sigv4.js   assinatura da Amazon
│   ├── preload/
│   │   └── preload.js         ponte (window.ac)
│   ├── renderer/              interface do painel (React)
│   │   ├── index.html
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── pages/             telas: Login, Devices, Control
│   │   ├── components/        peças: temperatura, modo
│   │   ├── hooks/             lógica do React
│   │   └── styles/            CSS
│   └── shared/
│       └── constants.js       valores usados pelos dois lados
├── test/
├── package.json
└── README.md
```

## Caminho de um comando

```
renderer → preload → ipc.js → services → nuvem da TCL → ar-condicionado
```

## Regras

- `renderer/` nunca importa nada de `main/`. Os pedidos passam pelo `preload`.
- `shared/` não tem segredo nem acesso à internet.
- O que precisa funcionar com o painel fechado fica em `main/`.
