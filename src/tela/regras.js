/* Monta a regra de um jogo que não tem texto próprio, a partir do gênero, do que a internet sabe dele e das
   regras do torneio. Assim qualquer biblioteca funciona, sem ninguém escrever jogo por jogo. */
// Erros da tela vão para o diagnóstico (ajustes.js). Aqui, porque este é o primeiro arquivo a carregar.
addEventListener("error", e =>
  mgt.anota(`erro na tela: ${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno})`),
);
addEventListener("unhandledrejection", e => mgt.anota("erro na tela: " + (e.reason?.stack || e.reason)));

const MODELOS = {
  luta: [
    "Modo versus de 2 jogadores, na configuração padrão.",
    "Uma luta no padrão do jogo: quem ganhar leva.",
  ],
  corrida: ["Corrida de 2 jogadores, mesma pista para os dois.", "Quem chegar na frente vence."],
  esporte: [
    "Uma partida de 2 jogadores, um contra o outro, no tempo mais curto.",
    "Empatou? Prorrogação ou mais uma partida.",
  ],
  tiro: ["Mata-mata de 2 jogadores, um contra o outro.", "Vence quem fizer 5 abates primeiro."],
  puzzle: ["Modo versus de 2 jogadores, mesma dificuldade.", "Vence quem ganhar 2 rodadas."],
  festa: [
    "Escolham o modo para 2 jogadores e sorteiem 3 minigames ou partidas curtas.",
    "Vence quem ganhar 2.",
  ],
  acao: [
    "Procurem o modo versus (batalha, duelo ou competição), não o de história.",
    "Quem vencer a disputa leva.",
  ],
  rpg: ["Batalha de 2 jogadores, com times prontos ou do mesmo nível.", "Quem derrotar o outro vence."],
  outro: [
    "Entrem no modo versus de 2 jogadores.",
    "Combinem antes de começar: uma partida, ou melhor de 3 se for rápida.",
  ],
};
// Texto próprio (da pessoa ou de um pacote), se houver; senão, o modelo. opts = regras do torneio, só para mostrar.
function regrasDe(g, opts = {}) {
  if (g.regras?.length) return g.regras;
  if (g.fisico) return ["Combinem as regras antes de começar."];
  const r = [...(MODELOS[g.genero] || MODELOS.outro)];
  if (g.genero === "corrida" && g.tela2)
    r[0] = "Corrida de 2 jogadores em tela dividida, mesma pista para os dois.";
  if (g.max > 2 && ["tiro", "festa", "acao"].includes(g.genero)) r[0] += " Só vocês dois, sem o computador.";
  if (opts.tempo) r.push("Acabou o tempo? Vence quem estiver na frente.");
  return r;
}

/* ---------- pacotes de regras ----------
   Formato do arquivo: {formato:"mgt-regras", versao:1, nome, jogos:[{chaves, nome, genero, regras, dica, ctl, botoes, local, motivo, modo}]}.
   Jogo físico vem com fisico:true, emoji e cor. "chaves" diz qual é o jogo sem depender do PC: sistema + nome, ou a ROM. */
const TEXTOS = ["nome", "genero", "regras", "dica", "ctl"];
const mesmoJogo = (a, b) => {
  const id = l => l.find(k => k.startsWith("id:"));
  if (id(a) && id(b)) return id(a) === id(b); // dois modos do mesmo jogo têm nomes iguais, mas ids diferentes
  return a.some(k => b.includes(k));
};
// As chaves do jogo e as de "qualquer console" ("*:nome"), que um pacote pode usar quando a versão não importa.
const chavesTodas = g => {
  const l = g.chaves || [];
  if (g.local === "portatil") return l;
  return [...l, ...l.filter(k => !/^id:|:#/.test(k)).map(k => "*" + k.slice(k.indexOf(":")))];
};
// Índice dos pacotes importados, para não comparar cada jogo com milhares de entradas. Refeito em indexa().
let porChave = new Map();
function indexaPacotes() {
  porChave = new Map();
  let ordem = 0;
  for (const p of B.pacotes)
    for (const j of p.jogos) {
      if (j.fisico) continue;
      const e = { j, ordem: ordem++ };
      for (const k of j.chaves) porChave.set(k, [...(porChave.get(k) || []), e]);
    }
}
// Entradas dos pacotes importados que falam deste jogo, da mais antiga para a mais nova.
function entradas(g) {
  const chaves = chavesTodas(g),
    achou = new Set(chaves.flatMap(k => porChave.get(k) || []));
  return [...achou]
    .sort((a, b) => a.ordem - b.ordem)
    .map(e => e.j)
    .filter(j => mesmoJogo(j.chaves, chaves));
}
// Um jogo com modos nos pacotes vira um jogo por modo: "s123~batalha", "s123~minigames". Todos abrem o mesmo na Steam.
function porModo(g) {
  if (g.pacote) return [g]; // o pacote deste PC já separa os dele
  const modos = [...new Set(entradas(g).flatMap(j => j.modo || []))];
  if (!modos.length) return [g];
  return modos.map(modo => ({
    ...g,
    id: g.id + "~" + modo.toLowerCase(),
    nome: g.nome + " — " + modo,
    modo,
  }));
}
// Textos que os pacotes importados dão a este jogo. O último importado vale mais.
function dosPacotes(g) {
  const o = {};
  for (const j of entradas(g))
    if (!j.modo || j.modo === g.modo) {
      for (const k of TEXTOS) if (j[k]) o[k] = j[k];
      if (j.local) Object.assign(o, { local: j.local, motivo: j.motivo });
      if (g.nucleo && j.botoes?.[g.nucleo]) o.botoesPacote = j.botoes[g.nucleo]; // os botões mudam com o emulador
    }
  return o;
}
// Jogos físicos que vieram nos pacotes.
const fisicosDosPacotes = () => {
  const m = new Map();
  for (const p of B.pacotes)
    for (const j of p.jogos)
      if (j.fisico) m.set("x" + j.nome, { ...j, id: "x" + j.nome, plat: "Jogo físico" });
  return [...m.values()];
};
// O que a pessoa escreveu, pronto para virar arquivo. Só o que ela mudou: o resto fica por conta de quem importar.
function minhasRegras() {
  const l = [];
  for (const [id, e] of Object.entries(B.edit)) {
    const g = ORIG[id];
    if (!g) continue;
    const muda = Object.fromEntries(TEXTOS.filter(k => e[k]?.length).map(k => [k, e[k]]));
    if (g.fisico)
      l.push({ fisico: true, emoji: e.emoji || g.emoji, cor: e.cor || g.cor, ...textos(g), ...muda });
    else if (Object.keys(muda).length) l.push({ chaves: g.chaves, jogo: g.nome, modo: g.modo, ...muda });
  }
  for (const g of B.manual) l.push({ fisico: true, emoji: g.emoji, cor: g.cor, ...textos(g) });
  return l;
}
const textos = g => Object.fromEntries(TEXTOS.filter(k => g[k]?.length).map(k => [k, g[k]]));

/* ---------- tela ---------- */
function jogosQueTenho(p) {
  const meus = new Map();
  for (const g of Object.values(ORIG))
    for (const k of chavesTodas(g)) meus.set(k, [...(meus.get(k) || []), g]);
  const tenho = j => j.chaves.some(k => meus.get(k)?.some(g => mesmoJogo(j.chaves, chavesTodas(g))));
  return p.jogos.filter(j => j.fisico || tenho(j)).length;
}
const resumo = p => `${pl(p.jogos.length, "jogo", "jogos")}, ${jogosQueTenho(p)} na sua lista`;
function telaPacotes() {
  const minhas = minhasRegras().length;
  modal(`<h2>📜 Regras dos jogos</h2>
    <p class="muted">Todo jogo tem uma regra montada pelo gênero. Os pacotes trazem textos melhores, e o que você escrever em Meus jogos (X) vale mais que tudo.</p>
    <div class="pads">
      ${STEAM.pacote ? `<div class="pasta"><div><b>Pacote deste PC</b><small>${pl(STEAM.pacote, "jogo", "jogos")} com texto próprio. Só existe aqui, não vem com o app</small></div><button data-pk="padrao">${B.semPadrao ? "Desligado" : "Ligado"}</button></div>` : ""}
      ${B.pacotes.map((p, i) => `<div class="pasta"><div><b>${esc(p.nome)}</b><small>${resumo(p)}</small></div><button data-pk="${i}">Tirar</button></div>`).join("")}
    </div>
    <div class="row" style="margin-top:14px"><button class="gold" id="bImporta">Importar pacote</button><button id="bExporta" ${minhas ? "" : "disabled"}>${minhas ? `Exportar as minhas (${minhas})` : "Você ainda não escreveu regras"}</button></div>`);
  $("#modalBox")
    .querySelectorAll("[data-pk]")
    .forEach(b => (b.onclick = () => mexePacote(b.dataset.pk)));
  $("#bImporta").onclick = telaImportar;
  $("#bExporta").onclick = exporta;
}
async function mexePacote(k) {
  if (k === "padrao") B.semPadrao = !B.semPadrao;
  else {
    if (
      !(await ask(`Tirar o pacote "${B.pacotes[k].nome}"? As regras que você escreveu continuam.`, "Tirar"))
    )
      return;
    B.pacotes.splice(+k, 1);
  }
  indexa();
  save();
  telaPacotes();
}
async function telaImportar() {
  const { lista, pastas } = await mgt.pacotes();
  modal(
    `<h2>📥 Importar pacote</h2><p class="muted">Procurei arquivos de regras em: ${esc(pastas.join(", "))}.</p>
    <div class="pads">${lista.map((p, i) => `<div class="pasta"><div><b>${esc(p.nome)}</b><small>${resumo(p)} · ${esc(p.arquivo)}</small></div><button class="green" data-pi="${i}">Importar</button></div>`).join("") || `<div class="pasta">Nenhum arquivo de regras encontrado. Ponha o arquivo numa dessas pastas e abra esta tela de novo.</div>`}</div>`,
    "Voltar",
  );
  $("#bMClose").onclick = telaPacotes;
  $("#modalBox")
    .querySelectorAll("[data-pi]")
    .forEach(
      b =>
        (b.onclick = () => {
          const { id, nome, jogos } = lista[b.dataset.pi];
          // o mesmo pacote de novo = atualizar. Mesmo nome de outra pessoa = outro pacote
          const outro = p => (id || p.id ? p.id !== id : p.nome !== nome);
          B.pacotes = [...B.pacotes.filter(outro), { id, nome, jogos }];
          indexa();
          save();
          telaPacotes();
          flash(`"${nome}" importado ✔`);
        }),
    );
}
function exporta() {
  openKb({
    rotulo: "Nome do pacote",
    valor: "Minhas regras",
    max: 30,
    ok: async v => {
      if (!v.trim()) return;
      B.meuPacote = B.meuPacote || crypto.randomUUID(); // reconhece os meus pacotes sem dizer quem sou
      save();
      const { arquivo: f, fora } = await mgt.exporta({
        id: B.meuPacote,
        nome: v.trim(),
        jogos: minhasRegras(),
      });
      if (!f) return flash("Não consegui gravar o arquivo");
      const falta = fora
        ? `<p class="muted">${pl(fora, "regra não pôde ir", "regras não puderam ir")}.</p>`
        : "";
      modal(
        `<h2>📤 Pacote pronto</h2><p>Mande este arquivo para quem quiser usar as suas regras. A pessoa põe em Downloads e abre Ajustes › Regras dos jogos › Importar.</p><p class="caminho">${esc(f)}</p>${falta}`,
        "Voltar",
      );
      $("#bMClose").onclick = telaPacotes;
    },
  });
}
