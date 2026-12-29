# Como funciona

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

**3. Assinatura SigV4.** Todo pedido ao AWS IoT é assinado com essa chave pelo método da própria Amazon (*Signature Version 4*). A chave secreta calcula a assinatura, mas **não é enviada**. A implementação está em [`aws.service.ts`](../src/main/services/aws/aws.service.ts).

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
3. **Comandos** (porta 6466): conexão TLS com o certificado já pareado. Cada botão envia o código de tecla do Android; os atalhos de apps enviam um link que a TV abre. A TV também avisa quando liga ou desliga. Para digitar, o texto volta com os contadores do campo selecionado na TV. A biblioteca lia os contadores errados e não lia mensagens com mais de 127 bytes; `patches/` corrige as duas coisas na instalação.

O certificado fica gravado criptografado. O código não é pedido de novo.

## Segurança

- A conexão com a TV **não confere o certificado dela**; use em uma rede em que você confia.
- **Sair da conta** apaga o token e a lista de ares. As TVs continuam, porque não dependem da conta TCL.

Os arquivos salvos estão na [referência de arquitetura](architecture/README.md#dados-do-usuário).
