# Mystery Game Tournament

Torneio de sofá com jogos sorteados. O app lê a sua biblioteca da Steam, sorteia um jogo para cada partida, abre pela Steam e cuida da chave. Vocês só jogam e dizem quem venceu.

Feito para usar **só com o controle**, no Steam Deck ou na TV, e funciona **sem internet** depois da primeira vez.

![Formatos e regras](docs/imagens/formato.png)
![Partida](docs/imagens/partida.png)

## O que faz

- **Cinco formatos:** mata-mata, double elimination, suíço, Brasileirão (pontos corridos) e Copa do Mundo, de 2 a 32 jogadores.
- **Regras opcionais:** melhor de 3 ou 5, quem perdeu escolhe, tempo por jogo com gongo, limite por gênero, botões na tela.
- **A sua biblioteca:** jogos da Steam e atalhos, inclusive de emuladores. Dá para filtrar, editar, salvar listas e criar jogos físicos.
- **Regras compartilháveis:** exporte as que você escreveu e mande para outra pessoa.
- **Listas opcionais:** há uma [lista pronta para baixar](opcionais/README.md), com regras de jogos conhecidos.

O app é uma casca: **não traz jogos, ROMs, capas nem textos por jogo**. Também não altera nada na Steam.

## Rodar

Precisa da Steam instalada e aberta pelo menos uma vez. Baixe na [página de versões](https://github.com/GabbaFernandes/mystery-game-tournament/releases).

- **Windows:** abra `Mystery-Game-Tournament-Instalador.exe`. O Windows avisa que o programa é desconhecido, porque ele não tem assinatura paga: clique em **Mais informações** e em **Executar assim mesmo**.
- **Linux e Steam Deck:** ponha `Mystery-Game-Tournament.AppImage` em uma pasta fixa. Nas propriedades do arquivo, marque que ele pode ser executado.

Para abrir no Modo Jogo ou na TV, use **Adicionar um jogo não Steam**, na Steam, e escolha o programa.

**Atualizar:** o app avisa quando há versão nova e, se você aceitar, baixa, troca e abre de novo. Também dá para fazer à mão: no Windows, abra o instalador novo; no Linux, troque o arquivo pelo novo, com o mesmo nome, e **marque de novo que ele pode ser executado**. Sem isso, ele não abre no Modo Jogo. O torneio, as escolhas e o atalho da Steam continuam.

**Remover:** no Windows, pela lista de programas; ele pergunta se apaga também os torneios. No Linux, apague o arquivo e, se quiser apagar os torneios, a pasta `~/.config/Mystery Game Tournament`.

### Pelo código

Precisa do [Node.js](https://nodejs.org).

```sh
npm install
npm start
```

Na primeira vez, o app mostra o que achou e pede para baixar a lista pública que diz quais jogos têm versus (cerca de 115 MB).

| Sistema | Situação |
|---|---|
| Steam Deck (Modo Jogo e Desktop) | Usado e testado |
| Outros Linux | Abre no CachyOS. Falta um torneio inteiro |
| Windows | Testado em um PC, com o instalador e sem instalar |

## Controles

| Botão | Faz |
|---|---|
| Direcional | Anda |
| A / ✕ | Confirma. No nome do vencedor, **segure** |
| B / ○ | Volta |
| X / □ | Edita o jogo, em Meus jogos |
| L1 e R1 | Trocam de etapa ou de aba |
| Start | Continua |

Com um jogo aberto, os controles não mexem no app até o jogo fechar.

## Créditos

Informações dos jogos: [LaunchBox Games Database](https://gamesdb.launchbox-app.com), com base no que o criador [escreveu no fórum oficial](https://forums.launchbox-app.com/topic/30050-tips-and-suggestions-for-games-database/). Este projeto não tem ligação com o LaunchBox nem com a Valve. [Detalhes](docs/privacidade.md#a-base-do-launchbox).

## Documentação

- [Como o código é organizado](docs/arquitetura.md)
- [Privacidade: o que entra e o que sai do PC](docs/privacidade.md)
- [Listas opcionais para baixar](opcionais/README.md)
- [Pacotes de regras](docs/pacotes-de-regras.md)
- [Desenvolver, testar e lançar versões](docs/desenvolvimento.md)
- [Mudanças de cada versão](CHANGELOG.md)
- [Roadmap até a 1.0](ROADMAP.md)
