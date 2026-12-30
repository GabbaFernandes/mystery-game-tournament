# Privacidade

**O app não usa a internet até alguém apertar um botão.**

| Quando | Com quem fala | O que envia |
|---|---|---|
| "Baixar e montar" ou "Baixar de novo" | LaunchBox Games Database | Nada sobre os jogos. É o download de um arquivo igual para todos |
| "Procurar atalhos de PC", **desligado de fábrica** | Loja da Steam | O nome de cada atalho que não é da loja nem de emulador |

Como em qualquer acesso, o site vê o endereço de internet do PC. Desligar a procura interrompe o que ainda estava na lista.

Ao abrir um jogo, quem age é a Steam, que usa a internet do jeito dela.

## Como isso é garantido

- Só `internet.js` acessa a rede, em um processo separado.
- A janela é proibida de acessar a rede e nem consegue resolver nomes de sites (`main.js`). Isso inclui o que o Chromium faria sozinho, como baixar dicionários.
- `npm run test:rede` roda a primeira execução inteira registrando as conexões e falha se houver alguma para fora.

## O que fica no PC

Em `~/.config/Mystery Game Tournament/` (no Windows, `%APPDATA%`):

| Arquivo | Conteúdo |
|---|---|
| `torneio.json`, `.bak` | Torneio, nomes dos jogadores e escolhas da biblioteca, e a cópia anterior |
| `config.json` | Pastas extras da Steam e se a procura na loja está ligada |
| `info/` | Resumo da base pública |
| `pacote.json` | Opcional. Textos e correções só daquele PC |

O **diagnóstico** (Ajustes › Algo deu errado?) grava em Downloads um arquivo com a versão, o sistema, os controles, números da biblioteca e do torneio, e as últimas mensagens de erro. Nomes de jogadores, de jogos, de pastas e do PC são tirados antes. O app mostra o conteúdo antes de gravar e não envia nada.

Exportar regras grava um arquivo em Downloads com as regras escritas, os jogos físicos criados e um código aleatório que identifica o pacote. Não leva nomes de jogadores.

## A base do LaunchBox

As informações dos jogos vêm da LaunchBox Games Database. Cada pessoa baixa o arquivo direto deles: o projeto não o redistribui e não usa imagens da base.

Não encontramos termos de uso nem licença formal. O uso se apoia no que Jason Carr, criador do LaunchBox, escreveu no fórum oficial: os dados "will all be freely available for any application to use" ([tópico 30050](https://forums.launchbox-app.com/topic/30050-tips-and-suggestions-for-games-database/)). A mensagem tem cerca de dez anos e não fala de uso comercial.

**Antes de abrir ao público:** pedir ao LaunchBox uma confirmação por escrito. O app mostra o crédito na primeira execução e em Ajustes › Biblioteca, e não tem ligação com o LaunchBox.
