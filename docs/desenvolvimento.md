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
- **`testes/app/controle*`** usa o controle virtual da Steam. Sem ele, é pulado. Não mexa em outro app com o controle enquanto roda.

No GitHub, a cada envio (`.github/workflows/testes.yml`), rodam os de `testes/unidade/`, em Linux e Windows, e os de `testes/app/` no Windows, menos os de controle. As fotos ficam na página da execução por 5 dias.

No Windows, `node testes/windows.js` faz o papel do `rodar.sh`. Ele registra uma Steam de mentira como dona de `steam://`, por isso se recusa a rodar em um PC com Steam.

O que os testes **não** cobrem: os controles no Windows, a Steam verdadeira abrindo um jogo, e o som.

Corrigiu um defeito? Acrescente a verificação em `testes/app/regressao.js` ou no teste da área.

## Variáveis para teste

| Variável | Para que serve |
|---|---|
| `MGT_DADOS` | Outra pasta de dados |
| `MGT_JANELA=1` | Abre em janela, não em tela cheia |
| `MGT_STEAM` | Outro comando no lugar da Steam |
| `MGT_BASE`, `MGT_LOJA` | Outro endereço para a base e para a loja |
| `MGT_PACOTES` | Outra pasta para importar e exportar regras |
| `MGT_ESPERA` | Segundos até desistir de um jogo que não abre |

Para ver a primeira execução sem perder nada: `MGT_DADOS=/tmp/mgt-novo npm start`.

## Jeito de escrever

- Código, comentários e textos em português. Comentário explica o porquê.
- `npm run formatar` antes de cada commit.
- Texto que veio de fora passa por `esc()` antes de virar HTML.
- Tudo precisa ser alcançável pelo direcional. O teste `telas` verifica.
- Uma conexão nova à internet precisa de um botão e de dizer o que envia.

## Versões

1. Trabalhe em um ramo por assunto e junte em `main` com os testes passando.
2. Anote a mudança em `CHANGELOG.md`, em "A seguir".
3. Para lançar: mude `version` no `package.json`, dê nome à seção do changelog e marque com `git tag v0.2.0`.

Número da versão: o último sobe em correções, o do meio em novidades, e o primeiro quando um save antigo deixar de abrir.

## Versão para Windows

`ferramentas/empacotar-windows.sh` roda no Linux e cria em `dist/` um `.zip` que funciona sem instalar. Ele baixa o Electron oficial e confere o arquivo antes de usar. Inclui o `diagnostico.bat`, que anota como a Steam avisa que um jogo está aberto.

O `testes/unidade/windows.js` só vale no Windows: ele muda o registro da Steam, por isso é pulado se já houver uma Steam no PC.

O Proton serve para esses testes, mas não para ver as telas: nele, o Electron não chega a criar a janela sem um monitor.

## Instalar no próprio Deck

`ferramentas/instalar.sh` copia o código para `~/MysteryGameTournament/app`, que o atalho da Steam abre por `mgt.py`. A versão anterior fica em `app-anterior`.
