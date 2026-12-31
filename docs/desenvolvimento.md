# Desenvolver, testar e lançar versões

## Testes

```sh
npm test                          # todos, uns 2 minutos
testes/rodar.sh regras telas      # só alguns
SEED=314 testes/rodar.sh robo     # repete uma sequência do robô
npm run test:rede                 # nenhuma conexão para fora
```

Eles usam uma Steam de mentira com jogos inventados (`testes/apoio/biblioteca.js`): não leem a sua biblioteca, não abrem jogos e não usam a internet.

- **`testes/unidade/`** roda sem janela: disco, leitura da Steam, base pública, pacotes e 10.000 torneios.
- **`testes/app/`** abre o app de verdade, invisível, pelo `gamescope`. As fotos ficam na pasta que o comando mostra.
- **`testes/fotos/`** guarda as fotos aprovadas de cada tela. O teste `telas` compara com elas, no Linux. Mudou o visual de propósito? Olhe as fotos novas e aprove com `MGT_APROVAR=1 testes/rodar.sh telas`. As fotos aprovadas entram no mesmo commit da mudança.
- **`testes/app/controle*`** usa o controle virtual da Steam. Sem ele, é pulado. Não mexa em outro app com o controle enquanto roda.

No GitHub, a cada envio (`.github/workflows/testes.yml`), rodam os de `testes/unidade/`, em Linux e Windows, e os de `testes/app/` no Windows, menos os de controle. As fotos ficam na página da execução por 5 dias.

No Windows, `node testes/windows.js` faz o papel do `rodar.sh`. Ele registra uma Steam de mentira como dona de `steam://`, por isso se recusa a rodar em um PC com Steam.

O que os testes **não** cobrem: os controles no Windows, a Steam verdadeira abrindo um jogo, e o som.

Corrigiu um defeito? Acrescente a verificação em `testes/app/regressao.js` ou no teste da área.

## Variáveis para teste

| Variável | Para que serve |
|---|---|
| `MGT_DADOS` | Outra pasta de dados |
| `MGT_IDIOMA` | Idiomas do sistema, na ordem: `MGT_IDIOMA=ja npm start`. Só vale se o app estiver em "seguir o sistema" |
| `MGT_JANELA=1` | Abre em janela, não em tela cheia |
| `MGT_STEAM` | Outro comando no lugar da Steam |
| `MGT_BASE`, `MGT_LOJA` | Outro endereço para a base e para a loja |
| `MGT_ATUALIZA` | Outro endereço para a lista de versões. Liga o atualizador também na pasta do código |
| `MGT_PACOTES` | Outra pasta para importar e exportar regras |
| `MGT_ESPERA` | Segundos até desistir de um jogo que não abre |

Para ver a primeira execução sem perder nada: `MGT_DADOS=/tmp/mgt-novo npm start`.

## Jeito de escrever

- Código, comentários e textos em português. Comentário explica o porquê.
- `npm run formatar` antes de cada commit.
- Texto que a pessoa lê vai em `src/textos/`, nunca no meio do código. O teste `textos` verifica.
- Texto que veio de fora passa por `esc()` antes de virar HTML.
- Tudo precisa ser alcançável pelo direcional. O teste `telas` verifica.
- Uma conexão nova à internet precisa de um botão e de dizer o que envia. A única automática é a procura de versão nova.

## Idiomas

Para acrescentar um:

1. Copie `src/textos/pt-BR.js` com o código do idioma no nome e traduza. As funções cuidam de plural e ordem.
2. Ponha o código em `IDIOMAS`, em `src/principal/idioma.js`.
3. Crie `testes/app/telas-<código>.js`, igual aos outros, e a linha dele em `IGUAIS`, no teste `textos`, com as palavras que são mesmo iguais às do português.
4. Acrescente o idioma ao instalador: `config.js` e `desinstalar.nsh`.
5. Rode `testes/rodar.sh textos idioma painel telas-<código>` e olhe as fotos.

As letras japonesas (`MGT Noto Sans JP` e `MGT Dela Gothic One`) foram reduzidas aos kanji mais comuns (JIS nível 1), com o `pyftsubset`, para pesar 1,3 MB. Um kanji raro no nome de alguém vem da letra do sistema. Nos textos do app, o teste `textos` não deixa usar um de fora.

## Versões

1. Trabalhe em um ramo por assunto e junte em `main` com os testes passando.
2. Anote a mudança em `CHANGELOG.md`, em "A seguir".
3. Para lançar: mude `version` no `package.json`, dê nome à seção do changelog e marque com `git tag v0.2.0`.
4. Rode `ferramentas/guardar-saves.sh v0.2.0`: ele joga torneios naquela versão e guarda os saves em `testes/saves/`. O teste `saves` prova que as próximas abrem todos. Save guardado não se refaz nem se apaga.

5. Publique com `gh release create`, com os dois instaladores e **estes nomes**: `Mystery-Game-Tournament.AppImage` e `Mystery-Game-Tournament-Instalador.exe`. É assim que o app instalado acha a versão nova:
   - as novidades que o app mostra são a lista depois de um título em negrito, um por idioma: `**Novidades**`, `**What's new**`, `**Novedades**`, `**新機能**` e `**Nouveautés**`. Sem o do idioma, vale o inglês e depois o português. O `**Novidades**` é obrigatório: é o que as versões até a 0.6 procuram;
   - a marcação precisa ser só `v` e o número, como `v0.5.0`;
   - os itens embaixo de `**Novidades**`, no texto do lançamento, aparecem no aviso;
   - o que está marcado como teste (`--prerelease`) só chega a quem usa uma versão antes da 1.0.

Número da versão: o último sobe em correções, o do meio em novidades, e o primeiro quando um save antigo deixar de abrir.

## Instaladores

`ferramentas/instaladores/montar.sh` usa o electron-builder, que fica em uma pasta própria para não pesar no `npm install`.

- **AppImage:** monte no Linux, com `montar.sh linux`. O nome do arquivo não leva a versão, para o atalho da Steam continuar valendo ao atualizar.
- **Windows:** quem monta é o GitHub (`.github/workflows/instaladores.yml`), porque o desinstalador precisa de um Windows. O `.exe` fica na página da execução por 14 dias.

`testes/instalador.js` recebe uma versão velha e a nova: instala, abre um torneio salvo, atualiza pelo próprio app (com um GitHub de mentira) e à mão, desinstala e procura sobras. No Windows, roda no GitHub. No Linux:

```sh
VERSAO=0.0.1 ferramentas/instaladores/montar.sh linux && mkdir -p dist/velho && mv dist/*.AppImage dist/velho/
ferramentas/instaladores/montar.sh linux
node testes/instalador.js dist/velho/*.AppImage dist/*.AppImage
```

O app não tem assinatura paga (decisão da 0.4), então o Windows mostra um aviso. Rever na 1.0.

## Versão para Windows sem instalar

`ferramentas/empacotar-windows.sh` roda no Linux e cria em `dist/` um `.zip` que funciona sem instalar. Ele baixa o Electron oficial e confere o arquivo antes de usar. Inclui o `diagnostico.bat`, que anota como a Steam avisa que um jogo está aberto.

O `testes/unidade/windows.js` só vale no Windows: ele muda o registro da Steam, por isso é pulado se já houver uma Steam no PC.

O Proton serve para esses testes, mas não para ver as telas: nele, o Electron não chega a criar a janela sem um monitor.

## Instalar no próprio Deck

`ferramentas/instalar.sh` copia o código para `~/MysteryGameTournament/app`, que o atalho da Steam abre por `mgt.py`. A versão anterior fica em `app-anterior`.
