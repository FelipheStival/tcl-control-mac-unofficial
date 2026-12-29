# Painel (`src/renderer`)

## 1. Camadas

| Camada | Pasta | Papel | Usa |
|---|---|---|---|
| Aplicação | `main.tsx`, `App.tsx` | Liga o React e escolhe a tela | tudo abaixo |
| Telas | `pages/` | Uma tela inteira: busca dados e junta as peças | componentes, hooks, stores |
| Peças | `components/` | Desenham o que recebem | outros componentes |
| Lógica | `hooks/`, `stores/` | Comportamento reaproveitado e estado entre telas | `window.ac`, `window.tv` |

As dependências descem: um componente não importa uma tela.

## 2. Pastas

```
src/renderer/
├── main.tsx, App.tsx
├── pages/          Login, Devices, AddDevice, Control, TvRemote
├── components/     botões, cartões, ar-condicionado, direcional...
├── hooks/          atualização automática, envio com espera
├── stores/         conta, aparelho e TV (Zustand)
├── interfaces/     tipos usados só pelo painel
├── enums/          opções usadas só pelo painel
└── styles/         CSS
```

## 3. Onde colocar

| É... | Vai em |
|---|---|
| Uma tela | `pages/` |
| Um pedaço visual usado por telas | `components/` |
| Lógica com hooks do React | `hooks/` |
| Estado que mais de uma tela usa | `stores/` |
| Tipo de propriedade ou de estado | `interfaces/` |

## 4. Atual vs. desejado

| Hoje | Desejado |
|---|---|
| `pages/Control.tsx` cuida dos pedidos e da concorrência | Um hook próprio |
| Estilos de botão repetidos no CSS | Variantes do `Button` |
