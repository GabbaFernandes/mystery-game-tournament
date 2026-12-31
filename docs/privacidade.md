# Privacidade

**Sozinho, o app só faz uma coisa na internet: ao abrir, pergunta ao GitHub se há versão nova.** Dá para desligar em Ajustes › Versão. O resto depende de alguém apertar um botão.

| Quando | Com quem fala | O que envia |
|---|---|---|
| Ao abrir (**ligado de fábrica**) ou "Procurar versão nova" | GitHub | Nada sobre a pessoa, os jogos ou o torneio. É o pedido da lista de versões |
| "Atualizar agora" | GitHub | Nada. É o download da versão nova |
| "Baixar e montar" ou "Baixar de novo" | LaunchBox Games Database | Nada sobre os jogos. É o download de um arquivo igual para todos |
| "Procurar atalhos de PC", **desligado de fábrica** | Loja da Steam | O nome de cada atalho que não é da loja nem de emulador |

Como em qualquer acesso, o site vê o endereço de internet do PC. Desligar a procura interrompe o que ainda estava na lista.

Ao abrir um jogo, quem age é a Steam, que usa a internet do jeito dela.

## Como isso é garantido

- Só `internet.js` e `atualiza.js` acessam a rede, em processos separados.
- A versão nova só é aceita se vier do repositório do app e se o código SHA-256 do arquivo for o publicado. Quem controla a conta do GitHub controla as atualizações: o app não tem assinatura própria.
- O app que roda pela pasta do código ou pelo zip não procura versão nova.
- A janela é proibida de acessar a rede e nem consegue resolver nomes de sites (`main.js`). Isso inclui o que o Chromium faria sozinho, como baixar dicionários.
- `npm run test:rede` roda a primeira execução inteira registrando as conexões e falha se houver alguma para fora.

## O que fica no PC

Em `~/.config/Mystery Game Tournament/` (no Windows, `%APPDATA%`):

| Arquivo | Conteúdo |
|---|---|
| `torneio.json`, `.bak` | Torneio, nomes dos jogadores e escolhas da biblioteca, e a cópia anterior |
| `config.json` | Idioma, pastas extras da Steam e se as procuras na loja e de versão nova estão ligadas |
| `info/` | Resumo da base pública |
| `pacote.json` | Opcional. Textos e correções só daquele PC |

O **diagnóstico** (Ajustes › Algo deu errado?) grava em Downloads um arquivo com a versão, o sistema, os controles, números da biblioteca e do torneio, e as últimas mensagens de erro. Nomes de jogadores, de jogos, de pastas e do PC são tirados antes. O app mostra o conteúdo antes de gravar e não envia nada.

Exportar regras grava um arquivo em Downloads com as regras escritas, os jogos físicos criados e um código aleatório que identifica o pacote. Não leva nomes de jogadores.

## A base do LaunchBox

As informações dos jogos vêm da LaunchBox Games Database. Cada pessoa baixa o arquivo direto deles: o projeto não o redistribui e não usa imagens da base.

Não encontramos termos de uso nem licença formal. O uso se apoia no que Jason Carr, criador do LaunchBox, escreveu no fórum oficial: os dados "will all be freely available for any application to use" ([tópico 30050](https://forums.launchbox-app.com/topic/30050-tips-and-suggestions-for-games-database/)). A mensagem tem cerca de dez anos e não fala de uso comercial.

O dono do projeto decidiu seguir com a base, que outros projetos abertos também usam. O app mostra o crédito na primeira execução e em Ajustes › Biblioteca, e não tem ligação com o LaunchBox.
