# Pacotes de regras

Um pacote é um arquivo `.json` com regras de jogos, para passar de uma pessoa a outra. Também pode dizer quais jogos têm versus. Ele não abre programas nem escolhe o que a Steam abre.

- **Exportar:** Ajustes › Regras dos jogos › Exportar as minhas. O arquivo vai para Downloads.
- **Importar:** ponha o arquivo em Downloads, na Área de Trabalho ou em Documentos e use Importar pacote.

Há uma lista pronta em [`opcionais/`](../opcionais/README.md).

Importar de novo o pacote da mesma pessoa atualiza o anterior. O que você mesmo escreveu sempre vale mais.

## Formato

```json
{
  "formato": "mgt-regras",
  "versao": 1,
  "id": "código aleatório de quem exportou",
  "nome": "Regras da Ana",
  "jogos": [
    {
      "chaves": ["snes:nomedojogo"],
      "jogo": "Nome do Jogo",
      "regras": ["Uma partida de 3 minutos.", "Empatou? Mais uma."],
      "dica": "Desliguem os itens.",
      "ctl": "A pula, B corre"
    },
    { "fisico": true, "nome": "Dardos", "genero": "festa", "emoji": "🎯", "cor": "#aa3300", "regras": ["Três dardos cada."] }
  ]
}
```

| Campo | Limite |
|---|---|
| `chaves` | Até 8. Dizem qual é o jogo: `sistema:nome` sem espaços nem acentos, `*:nome` para qualquer console, ou `arcade:#rom` |
| `nome` | 50 letras. Troca o nome que aparece |
| `genero` | `luta`, `corrida`, `esporte`, `tiro`, `puzzle`, `festa`, `acao`, `rpg` ou `outro` |
| `regras` | Até 5, de 140 letras |
| `dica`, `ctl` | 140 letras. `ctl` são os botões |
| `botoes` | Botões por emulador do RetroArch: `{"fbneo": "A soca"}`. Vale quando não há `ctl` |
| `local` | Corrige a leitura. `versus` põe o jogo na roleta; `coop`, `solo`, `link` e `reveza` tiram; `duvida` manda para a lista de conferir |
| `modo` | 30 letras. Separa um jogo em dois na roleta: uma entrada para cada modo, com as mesmas `chaves`. Os dois abrem o mesmo jogo |
| `motivo` | 140 letras. O que falta conferir, quando `local` é `duvida` |
| `fisico` | Jogo sem Steam. Precisa de `nome`; aceita `emoji` e `cor` |

O que a pessoa escolheu em Meus jogos vale mais que `local`. Exportar pelo app não inclui `botoes`, `local` nem `motivo`: para esses, edite o arquivo.

`jogo` serve só para quem lê o arquivo. Campos desconhecidos são descartados na importação (`confere()`, em `pacotes.js`).
