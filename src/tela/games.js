/* Biblioteca: o que vem da Steam (steam.js) + o que a pessoa mudou, criou ou tirou. Vale para todos os torneios. */
const salvo = mgt.load() || {};
const B =
  salvo.bib ||
  (s => ({ enabled: s.enabled || {}, extra: s.extra || [], nao: s.nao || [], nomes: s.nomes || {} }))(
    salvo.S || {},
  ); // antes ficava dentro do torneio
for (const [k, v] of Object.entries({
  enabled: {},
  extra: [],
  nao: [],
  nomes: {},
  edit: {},
  manual: [],
  fora: [],
  listas: [],
  pacotes: [], // regras importadas: [{nome, jogos}]
}))
  B[k] = B[k] || v;
const GENEROS = {
  luta: "Luta",
  corrida: "Corrida",
  esporte: "Esporte",
  tiro: "Tiro",
  puzzle: "Puzzle",
  festa: "Festa",
  acao: "Ação e aventura",
  rpg: "RPG e estratégia",
  outro: "Outros",
};
let STEAM = mgt.scan(),
  TODOS = {},
  ORIG = {}, // cada jogo antes do que a pessoa mudou
  GAMES = [],
  OUTROS = [];
// Junta Steam, jogos criados e mudanças da pessoa nas listas que o app usa. Chamar depois de mexer em B.
function indexa() {
  const por = {};
  indexaPacotes();
  ORIG = {};
  // vale mais quem vem depois: pacote deste PC, pacotes importados, o que a pessoa escreveu
  const poe = (g, sem) => {
    const o = { ...g, ...dosPacotes(g) };
    o.fisico = !o.steam;
    const botoes = [
      o.ctl || o.botoesPacote || (!B.semPadrao && o.botoes),
      o.ficha && !o.ctl && "Select põe ficha, Start entra.",
    ];
    o.ctl = botoes.filter(Boolean).join(" ");
    ORIG[g.id] = o;
    const e = { ...o, ...B.edit[g.id], sem };
    if (!GENEROS[e.genero]) e.genero = "outro";
    por[g.id] = e;
    if (g.steam && !por["s" + g.steam]) por["s" + g.steam] = e;
    return e;
  };
  // desligar o pacote deste PC tira só os textos; os jogos e as escolhas continuam
  const cru = g => (B.semPadrao && g.pacote && g.steam ? { ...g, regras: undefined, dica: undefined } : g);
  // a leitura diz quem tem versus; um pacote importado pode corrigir, nos dois sentidos
  const temVersus = (g, sim) => {
    const { local } = dosPacotes(g);
    return local ? local === "versus" : sim;
  };
  const sim = [],
    nao = [];
  for (const g of STEAM.roleta.map(cru).flatMap(porModo)) (temVersus(g, true) ? sim : nao).push(g);
  for (const g of STEAM.outros.flatMap(porModo)) (temVersus(g, false) ? sim : nao).push(g);
  const rol = [...sim, ...fisicosDosPacotes(), ...B.manual].map(g => poe(g, false)),
    out = nao.map(g => poe(g, true));
  // Um jogo que ganhou regra própria troca de id ("s123" vira "sf3"): leva junto o que a pessoa escolheu.
  for (const g of rol) {
    const velho = "s" + g.steam;
    if (!g.steam || g.id === velho) continue;
    if (g.modo) {
      // os modos começam como o jogo estava; a escolha antiga fica guardada para quando o pacote sair
      if (g.id in B.enabled) continue;
      B.enabled[g.id] = B.enabled[velho] ?? !B.nao.includes(velho);
      if (B.fora.includes(velho)) B.fora.push(g.id);
      continue;
    }
    if (velho in B.enabled) B.enabled[g.id] = B.enabled[velho];
    if (B.nao.includes(velho)) B.enabled[g.id] = false;
    if (B.edit[velho]) B.edit[g.id] = B.edit[velho];
    if (B.fora.includes(velho)) B.fora.push(g.id);
    delete B.enabled[velho];
    delete B.edit[velho];
    for (const k of ["nao", "fora", "extra"]) B[k] = B[k].filter(id => id !== velho);
    Object.assign(g, B.edit[g.id]);
  }
  TODOS = por;
  const tirado = g => B.fora.includes(g.id);
  GAMES = [...rol, ...out.filter(g => B.extra.includes(g.id))].filter(g => !tirado(g));
  OUTROS = out.filter(g => !B.extra.includes(g.id) && !tirado(g));
  GAMES.forEach(g => {
    if (!(g.id in B.enabled)) B.enabled[g.id] = !B.nao.includes(g.id);
  });
}
indexa();
// Jogo pelo id; nunca falha, nem para jogo que sumiu da Steam.
const G = new Proxy(
  {},
  {
    get: (_, k) =>
      TODOS[k] ||
      (typeof k === "string"
        ? {
            id: k,
            nome: B.nomes[k] || "Jogo removido",
            plat: "—",
            genero: "outro",
            regras: ["Este jogo não está mais na lista. Sorteiem outro."],
            emoji: "❔",
            cor: "#444",
          }
        : undefined),
  },
);
// Os que a pessoa quer na roleta.
const ligados = () => GAMES.filter(g => B.enabled[g.id]);
// Endereço que a Steam abre.
const link = g => (g.steam ? `steam://rungameid/${g.steam}` : null);
