# TCL Control para Mac

Controle o ar-condicionado TCL e a Google TV pela barra de menu do Mac.

> **App não oficial**, sem vínculo com a TCL. Ele usa um protocolo não documentado, que pode mudar ou parar de funcionar sem aviso. Use por sua conta e risco.

## Telas

| Login | Aparelhos | Ar-condicionado |
|---|---|---|
| <img src="docs/screenshots/login.png" width="260" alt="Tela de login com e-mail e senha"> | <img src="docs/screenshots/aparelhos.png" width="260" alt="Lista com dois ares-condicionados e uma TV"> | <img src="docs/screenshots/ar-condicionado.png" width="260" alt="Ar-condicionado, modos e ventilação"> |

| Adicionar | Controle da TV | Tema claro |
|---|---|---|
| <img src="docs/screenshots/adicionar.png" width="260" alt="Aparelhos encontrados que ainda não estão na lista"> | <img src="docs/screenshots/tv.png" width="260" alt="Controle remoto da TV"> | <img src="docs/screenshots/tema-claro.png" width="260" alt="Tela do ar no tema claro"> |

<sub>Capturas com dados de exemplo. No Mac, o fundo do painel é o desfoque do que está atrás dele.</sub>

## O que faz

- **Ar-condicionado**, de qualquer lugar: liga, temperatura, modo e ventilação.
- **Google TV** no mesmo Wi-Fi: ligar, mousepad, direcional, voltar, início, volume e atalhos de apps. Na primeira busca, o Mac pede acesso à **rede local**; sem ele a TV não é encontrada.

## Como instalar

Para Macs com chip Apple. Baixe o `.dmg` na [página de versões](https://github.com/FelipheStival/tcl-control-mac/releases/latest), abra e arraste o app para **Applications**. O app não tem assinatura da Apple: na primeira vez, libere em **Ajustes do Sistema → Privacidade e Segurança → Abrir Mesmo Assim**.

Para gerar o instalador você mesmo, com Node.js 22.12 ou mais novo:

```bash
git clone https://github.com/FelipheStival/tcl-control-mac.git
cd tcl-control-mac
npm install
npm run dist
```

O arquivo fica na pasta `dist/`.

## Como rodar pelo código

Precisa de macOS e Node.js 22.12 ou mais novo.

```bash
git clone https://github.com/FelipheStival/tcl-control-mac.git
cd tcl-control-mac
npm install
npm run dev
```

Clique no ícone da barra de menu e entre com a conta do app **TCL Home**. Sua senha não é guardada.

## Testar e compilar com Docker

```bash
docker build --output out .
```

Roda os testes, confere os tipos e compila. O Docker **não abre o app**: o container é Linux.

## Documentação

- [Como funciona](docs/how-it-works.md): login, AWS IoT e TV
- [Desenvolvimento](docs/development.md): comandos no Mac e no Docker
- [Arquitetura](docs/architecture/README.md)

## Créditos

Protocolo da TCL a partir do [ha-tcl-home-unofficial-integration](https://github.com/nemesa/ha-tcl-home-unofficial-integration). TCL, Google TV, YouTube, Netflix, Prime Video e Disney+ são marcas de seus donos. Logos do YouTube, Netflix e Prime Video do [Simple Icons](https://simpleicons.org); o do Disney+ do Wikimedia Commons.

## Licença

[MIT](LICENSE)
