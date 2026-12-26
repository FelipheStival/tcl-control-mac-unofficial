# Desenvolvimento

## No Mac (para usar o app)

Precisa de macOS e Node.js 22.12 ou mais novo.

| Comando | Para quê |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Abre o app na barra de menu |
| `npm test` | Roda os testes |
| `npm run typecheck` | Confere os tipos |
| `npm run build` | Compila para `out/` |
| `npm run dist` | Gera o instalador `.dmg` em `dist/` |

### Instalador

A configuração fica em `electron-builder.yml` e o ícone em `build/icon.png`.

- Só para Macs com chip Apple (`arm64`).
- Sem conta paga da Apple: assinatura local e sem notarização.
- Pede acesso à **rede local**, usado para achar e controlar a TV.

## No Docker (para testar e compilar)

Precisa só do Docker ligado. Não precisa de Node na máquina.

| Comando | Para quê |
|---|---|
| `docker build --target check .` | Instala, testa e confere os tipos |
| `docker build --output out .` | Faz o mesmo, compila e copia o resultado para `out/` |

Quando nada mudou, o Docker reaproveita o resultado anterior. Para rodar tudo de novo, acrescente `--no-cache`.

**O que o Docker não faz:** o container é Linux, então não abre o ícone nem o painel no Mac, não fala com a TV e não gera instalador `.dmg`. Para usar o app, rode no Mac.

## Logs

Ficam em `~/Library/Logs/tcl-control-mac/app.log`, também pelo menu do ícone: **botão direito → Abrir logs**. Ao passar de 1 MB, o arquivo vira `app.old.log`.

E-mails, tokens e chaves são trocados por `[oculto]`. Ainda assim, leia o arquivo antes de publicar em uma issue.
