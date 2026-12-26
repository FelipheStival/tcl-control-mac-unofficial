# Processo principal (`src/main`)

## 1. Pastas

```
src/main/
├── main.ts                 liga o app e monta os services
├── tray/tray.ts            ícone e menu da barra de menu
├── window/window.ts        janela do painel
├── ipc/
│   ├── ipc.ts              pedidos da conta e do ar
│   ├── tv.ipc.ts           pedidos da TV
│   └── logged.ipc.ts       registra o que falha
└── services/
    ├── account.service.ts      entrar e sair da conta
    ├── log.service.ts          grava os logs em arquivo
    ├── session.service.ts      guarda o token
    ├── storage.service.ts      arquivo criptografado
    ├── device/                 o que se faz com cada aparelho
    │   ├── ac.service.ts           lista, lê e comanda o ar (nuvem)
    │   ├── device-list.service.ts  os ares escolhidos pelo usuário
    │   └── tv.service.ts           acha, pareia e comanda a TV (rede local)
    ├── tcl/                    a conta TCL
    │   ├── auth.service.ts         login
    │   ├── cloud.service.ts        endereços e tokens da nuvem
    │   └── cloud-access.service.ts reaproveita o acesso e tenta de novo
    ├── aws/aws.service.ts      chave temporária e assinatura
    └── http/http.service.ts    pedidos HTTP com JSON
```

## 2. Services

- Service é um trabalho reaproveitável, com ou sem requisição.
- É uma classe, com a classe e cada método documentados em JSDoc (`/** ... */`), em inglês.
- Recebe o que usa pelo construtor. O `main.ts` monta tudo, e os testes passam versões de mentira.

Para registrar algo, use o pacote `log` com o assunto (`log.get('tv').error(...)`). O `LogService` grava. **Nunca registre senha, token, certificado ou chave**: o service esconde os formatos conhecidos, mas é só uma segunda proteção.

## 3. Direção das dependências

```
main.ts → ipc/ → services/ → shared/
```

- O `ipc` não faz rede nem lê arquivo: chama um service.
- Um service não conhece o `ipc`, a janela nem o ícone.

## 4. Onde colocar

| Preciso de... | Vai em |
|---|---|
| Um comando ou leitura de aparelho | `services/device/` |
| Algo da conta ou da API da TCL | `services/tcl/` |
| Algo da Amazon | `services/aws/` |
| Um pedido HTTP genérico | `services/http/` |
| Um pedido novo do painel | `ipc/`, `preload/` e o canal em `shared/constants/ipc.ts` |
| Algo que roda com o painel fechado | `main/` |

## 5. Atual vs. desejado

| Hoje | Desejado |
|---|---|
| A sessão vencida é reconhecida pelo texto da mensagem | Um tipo de erro próprio |
| O `AuthService` faz o próprio `fetch` | Usar o `HttpService` |
| As dependências do `main` são conferidas só na revisão | Teste, como o de `shared/` |
