# TCL Control para Mac

Controle o ar-condicionado TCL e a Google TV pela barra de menu do Mac.

> **App não oficial**, sem vínculo com a TCL. Ele usa um protocolo não documentado, que pode mudar ou parar de funcionar sem aviso. Use por sua conta e risco.

## Telas

| Login | Aparelhos | Ar-condicionado |
|---|---|---|
| <img src="docs/screenshots/login.png" width="260" alt="Tela de login com e-mail e senha"> | <img src="docs/screenshots/aparelhos.png" width="260" alt="Lista com dois ares-condicionados e uma TV"> | <img src="docs/screenshots/ar-condicionado.png" width="260" alt="Termostato, modos e ventilação"> |

| Adicionar | Controle da TV | Tema claro |
|---|---|---|
| <img src="docs/screenshots/adicionar.png" width="260" alt="Aparelhos encontrados que ainda não estão na lista"> | <img src="docs/screenshots/tv.png" width="260" alt="Controle remoto da TV"> | <img src="docs/screenshots/tema-claro.png" width="260" alt="Tela do ar no tema claro"> |

<sub>Capturas com dados de exemplo. No Mac, o fundo do painel é o desfoque do que está atrás dele.</sub>

## O que faz

**Ar-condicionado** (de qualquer lugar, pela internet)
- Liga e desliga, temperatura de 16 a 31 °C, modo e ventilação.
- Mostra a temperatura do ambiente e quais aparelhos estão ligados.
- Atualiza ao abrir o painel e a cada 60 segundos, para refletir o controle remoto.

**Google TV** (no mesmo Wi-Fi) — *experimental, ainda em teste*
- Ligar/desligar, setas, OK, voltar, início, volume e mudo.

**Lista de aparelhos**
- Você escolhe o que aparece: **+** para adicionar, lixeira para remover.

## Como rodar

Precisa de macOS e Node.js 22.12 ou mais novo. Ainda não há instalador.

```bash
git clone https://github.com/FelipheStival/tcl-control-mac.git
cd tcl-control-mac
npm install
npm run dev
```

O ícone aparece na barra de menu: clique para abrir o painel, botão direito para sair. Entre com a mesma conta do app **TCL Home**.

| Comando | Para quê |
|---|---|
| `npm run dev` | Abre o app em desenvolvimento |
| `npm test` | Roda os testes |
| `npm run typecheck` | Confere os tipos |
| `npm run build` | Compila para a pasta `out/` |

## Arquitetura

Feito com **Electron, React, TypeScript e Zustand**. O Electron separa o app em processos, e cada um tem um papel:

```mermaid
flowchart LR
    subgraph Painel["renderer (React)"]
        T[Telas e stores]
    end
    subgraph Ponte["preload"]
        P["window.ac<br/>window.tv"]
    end
    subgraph Principal["main (segundo plano)"]
        I[ipc] --> S[services]
        S --> A[("arquivos<br/>criptografados")]
    end
    T --> P --> I
    S -- HTTPS --> N["Nuvem da TCL<br/>e AWS"]
    S -- "Wi-Fi local" --> TV[Google TV]
```

- **renderer:** só desenha. Não acessa rede nem arquivos, e nunca recebe o token.
- **preload:** a ponte, que expõe apenas os pedidos conhecidos.
- **main:** continua rodando com o painel fechado; guarda o acesso e fala com os aparelhos.
- **ipc:** recebe o pedido e chama um *service*. As regras ficam nos services, que são testados com TCL e TV de mentira.

A árvore de pastas e as regras do código estão em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Como funciona o login

```mermaid
sequenceDiagram
    actor U as Você
    participant App
    participant TCL
    U->>App: e-mail e senha
    App->>TCL: login (MD5 da senha, por HTTPS)
    TCL-->>App: usuário e token
    Note over App: grava usuário e token criptografados.<br/>A senha não é guardada.
    App->>TCL: onde fica a nuvem desta conta?
    TCL-->>App: endereços e região
    App->>TCL: renovar tokens
    TCL-->>App: saas_token e cognito_token
```

1. A TCL espera o **MD5** da senha, e não a senha. O pedido vai por HTTPS.
2. A resposta traz o **token**, gravado com o `safeStorage` do Electron, que usa o Keychain do macOS.
3. Antes de falar com os aparelhos, o app pergunta à TCL o endereço e a região da conta e pede dois tokens: o **`saas_token`**, para a API da TCL, e o **`cognito_token`**, para a Amazon. Eles ficam só na memória.
4. Se a TCL deixar de aceitar o acesso, o painel avisa **"Sua sessão expirou"** e volta ao login, mantendo a lista.

O app se identifica para a TCL como o aplicativo Android dela.

## IoT com a Amazon

O ar-condicionado não recebe comandos direto do Mac. A TCL usa o **AWS IoT**, onde cada aparelho tem um **Device Shadow**: um documento na nuvem com o estado dele.

```mermaid
sequenceDiagram
    participant App
    participant TCL
    participant Cognito as AWS Cognito
    participant IoT as AWS IoT (shadow)
    participant Ar as Ar-condicionado
    App->>TCL: quais são os meus aparelhos? (saas_token)
    TCL-->>App: lista
    App->>Cognito: troca o cognito_token
    Cognito-->>App: chave temporária
    App->>IoT: lê o shadow (assinado com SigV4)
    IoT-->>App: estado atual
    App->>IoT: publica "desired": 22 graus
    IoT->>Ar: entrega a mudança
    Ar->>IoT: informa o novo estado
```

**1. Lista de aparelhos.** Vem da própria TCL (`get_things`). O pedido leva uma assinatura: `MD5(horário + número aleatório + saas_token)`.

**2. Chave temporária.** O **AWS Cognito** troca o `cognito_token` por uma chave da Amazon que expira em pouco tempo. Ela nunca é gravada.

**3. Assinatura SigV4.** Todo pedido ao AWS IoT é assinado com essa chave pelo método da própria Amazon (*Signature Version 4*). A chave secreta calcula a assinatura, mas **não é enviada**. A implementação está em [`aws.service.ts`](src/main/services/aws/aws.service.ts).

**4. O shadow** tem três partes:

| Campo | Significado |
|---|---|
| `reported` | O que o aparelho informou |
| `desired` | O que foi pedido |
| `delta` | O que foi pedido e ele ainda não aplicou |

- **Ler:** o app junta `reported` com `delta`, para mostrar o último pedido mesmo antes da confirmação.
- **Comandar:** o app publica só o que mudou em `desired`, e apenas propriedades que o aparelho tem, como `powerSwitch`, `targetTemperature`, `workMode` e `windSpeed`.

A temperatura só é enviada **0,8 segundo depois do último toque**, para não disparar um comando por grau.

## Como funciona a TV

A TV não passa pela nuvem: o app fala com ela **pela rede local**, pelo mesmo protocolo do controle remoto do app Google TV.

1. **Busca:** procura na rede o serviço `_androidtvremote2._tcp` (mDNS).
2. **Pareamento** (porta 6467): o app gera um certificado, a TV mostra um código de 6 caracteres e você digita no Mac.
3. **Comandos** (porta 6466): conexão TLS com o certificado já pareado. Cada botão envia o código de tecla do Android.

O certificado fica gravado criptografado. O código não é pedido de novo.

## Dados e segurança

Ficam em `~/Library/Application Support/tcl-control-mac/files/`, criptografados:

| Arquivo | Conteúdo |
|---|---|
| `session.bin` | Usuário e token da TCL |
| `devices.bin` | Ares da lista |
| `tvs.bin` | TVs da lista |
| `tv.bin` | Certificados das TVs pareadas |

- A conexão com a TV **não confere o certificado dela**; use em uma rede em que você confia.
- **Sair da conta** apaga o token e a lista de ares. As TVs continuam, porque não dependem da conta TCL.

## Créditos

- Protocolo da TCL a partir do [ha-tcl-home-unofficial-integration](https://github.com/nemesa/ha-tcl-home-unofficial-integration).
- [`@kud/androidtv-remote`](https://www.npmjs.com/package/@kud/androidtv-remote) para a Google TV, [`bonjour-service`](https://www.npmjs.com/package/bonjour-service) para a busca na rede e ícones [Lucide](https://lucide.dev).

TCL e Google TV são marcas de seus donos.
