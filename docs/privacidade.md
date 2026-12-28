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

Exportar regras grava um arquivo em Downloads com as regras escritas, os jogos físicos criados e um código aleatório que identifica o pacote. Não leva nomes de jogadores.

## Pendente antes de distribuir

Os termos de uso da base do LaunchBox ainda não foram encontrados. É preciso confirmar se este uso é permitido.
