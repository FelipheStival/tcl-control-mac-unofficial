# Camada compartilhada (`src/shared`)

## 1. Duas regras

1. **Serve para combinar os processos:** entra o que o `main` e o `preload` ou o painel precisam entender do mesmo jeito. Algumas constantes usadas só pelo `main` (endereços, nomes de arquivo) também ficam aqui.
2. **Não tem estado nem efeito:** só tipos, enums e valores fixos. Nada de acesso à internet, arquivo ou segredo.

E não depende de nenhum lado: nem `main`, nem `renderer`, nem React, nem Electron.

## 2. Pastas

| Pasta | Conteúdo |
|---|---|
| `constants/` | Valores e nomes de canais, um arquivo por assunto |
| `enums/` | Opções com nome: modo, ventilação, teclas da TV |
| `interfaces/` | Formato dos dados que atravessam a ponte e os services |

## 3. Onde colocar

1. Só o painel usa? `renderer/interfaces/` ou `renderer/enums/`.
2. É tipo, enum ou valor fixo? `shared/`, na pasta correspondente.
3. Faz alguma coisa (rede, arquivo, cálculo com estado)? É um service, em `main/services/`.
