/* Monta a regra de um jogo que não tem texto próprio, a partir do gênero, do que a internet sabe dele e das
   regras do torneio. Assim qualquer biblioteca funciona, sem ninguém escrever jogo por jogo. */
// Erros da tela vão para o diagnóstico (ajustes.js). Aqui, porque este é o primeiro arquivo a carregar.
addEventListener("error", e =>
  mgt.anota(`erro na tela: ${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno})`),
);
addEventListener("unhandledrejection", e => mgt.anota("erro na tela: " + (e.reason?.stack || e.reason)));

const MODELOS = TX.modelos;
// Texto próprio (da pessoa ou de um pacote), se houver; senão, o modelo. opts = regras do torneio, só para mostrar.
function regrasDe(g, opts = {}) {
  if (g.regras?.length) return g.regras;
  if (g.fisico) return [TX.comum.combinem];
  const r = [...(MODELOS[g.genero] || MODELOS.outro)];
  if (g.genero === "corrida" && g.tela2) r[0] = TX.pacotes.telaDividida;
  if (g.max > 2 && ["tiro", "festa", "acao"].includes(g.genero)) r[0] += TX.pacotes.soVoces;
  if (opts.tempo) r.push(TX.pacotes.acabouTempo);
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
      if (j.fisico) m.set("x" + j.nome, { ...j, id: "x" + j.nome, plat: TX.comum.jogoFisico });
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
const resumo = p => TX.pacotes.resumo(p.jogos.length, jogosQueTenho(p));
function telaPacotes() {
  const minhas = minhasRegras().length;
  modal(`<h2>📜 ${TX.pacotes.titulo}</h2>
    <p class="muted">${TX.pacotes.explica}</p>
    <div class="pads">
      ${STEAM.pacote ? `<div class="pasta"><div><b>${TX.pacotes.destePC}</b><small>${TX.pacotes.destePCTxt(STEAM.pacote)}</small></div><button data-pk="padrao">${B.semPadrao ? TX.comum.desligado : TX.comum.ligado}</button></div>` : ""}
      ${B.pacotes.map((p, i) => `<div class="pasta"><div><b>${esc(p.nome)}</b><small>${resumo(p)}</small></div><button data-pk="${i}">${TX.comum.tirar}</button></div>`).join("")}
    </div>
    <div class="row" style="margin-top:14px"><button class="gold" id="bImporta">${TX.pacotes.importar}</button><button id="bExporta" ${minhas ? "" : "disabled"}>${minhas ? TX.pacotes.exportar(minhas) : TX.pacotes.nadaAExportar}</button></div>`);
  $("#modalBox")
    .querySelectorAll("[data-pk]")
    .forEach(b => (b.onclick = () => mexePacote(b.dataset.pk)));
  $("#bImporta").onclick = telaImportar;
  $("#bExporta").onclick = exporta;
}
async function mexePacote(k) {
  if (k === "padrao") B.semPadrao = !B.semPadrao;
  else {
    if (!(await ask(TX.pacotes.tirarPergunta(B.pacotes[k].nome), TX.comum.tirar))) return;
    B.pacotes.splice(+k, 1);
  }
  indexa();
  save();
  telaPacotes();
}
async function telaImportar() {
  const { lista, pastas } = await mgt.pacotes();
  modal(
    `<h2>📥 ${TX.pacotes.importar}</h2><p class="muted">${TX.pacotes.procurei(esc(pastas.join(", ")))}</p>
    <div class="pads">${lista.map((p, i) => `<div class="pasta"><div><b>${esc(p.nome)}</b><small>${resumo(p)} · ${esc(p.arquivo)}</small></div><button class="green" data-pi="${i}">${TX.pacotes.importarEste}</button></div>`).join("") || `<div class="pasta">${TX.pacotes.nenhum}</div>`}</div>`,
    TX.comum.voltar,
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
          flash(TX.pacotes.importado(nome));
        }),
    );
}
function exporta() {
  openKb({
    rotulo: TX.pacotes.nome,
    valor: TX.pacotes.nomePadrao,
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
      if (!f) return flash(TX.comum.naoGravou);
      const falta = fora ? `<p class="muted">${TX.pacotes.naoForam(fora)}</p>` : "";
      modal(
        `<h2>📤 ${TX.pacotes.feito}</h2><p>${TX.pacotes.feitoTxt}</p><p class="caminho">${esc(f)}</p>${falta}`,
        TX.comum.voltar,
      );
      $("#bMClose").onclick = telaPacotes;
    },
  });
}
