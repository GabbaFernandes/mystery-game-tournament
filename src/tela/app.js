/* Base da interface: estado do torneio, salvar e desfazer, capas, navegação entre telas, janelas e avisos.
   S = torneio atual | B = biblioteca de jogos (games.js) | H = fotos do S para desfazer | KNOWN = nomes já usados */

/* ===================== estado ===================== */
const TELAS = ["inicio", "jogadores", "formato", "jogos", "tour", "ajustes"],
  PASSOS = ["jogadores", "formato", "jogos"];
// Torneio vazio. opts são as regras escolhidas na tela de Formato.
const fresh = () => ({
  phase: "setup",
  players: [],
  opts: {
    bo: 1,
    boFinal: 3,
    mode: "match",
    repete: false,
    formato: "elim",
    rodadas: 0,
    turnos: 1,
    tempo: 0,
    lim: {},
    ctl: true,
  },
  saiu: [], // não podem mais ser sorteados
  sorteados: [], // todo sorteio feito, na ordem, para o limite por gênero
  T: null,
  roundGame: {},
  notice: null,
});
// Aceita saves de qualquer versão anterior e devolve no formato de hoje.
function migra(s) {
  const o = { ...fresh(), ...s };
  o.opts = { ...fresh().opts, ...s.opts };
  if ("finalBo3" in o.opts) {
    o.opts.boFinal = o.opts.finalBo3 ? 3 : 1;
    delete o.opts.finalBo3;
  }
  if (!o.T && o.phase === "tour" && s.rounds?.length) {
    o.T = F.antigo(s.rounds, o.players.length, o.opts.boFinal === 3);
    o.roundGame = Object.fromEntries(Object.entries(s.roundGame || {}).map(([k, v]) => ["W" + (+k + 1), v]));
  }
  if (o.T) F.renomeia(o.T);
  if ((o.phase === "tour" && !o.T) || o.phase === "novo") o.phase = "setup";
  const jogados = () => [
    ...new Set((o.T?.ms || []).flatMap(m => [...m.games, ...(m.cur ? [m.cur] : [])]).map(x => G[x.g].id)),
  ];
  if (!s.saiu) {
    // antes se guardava o que restava na roleta (pool); agora, o que já saiu
    const resta = new Set((s.pool || []).map(id => G[id].id));
    o.saiu = o.opts.repete ? [] : jogados().filter(id => !resta.has(id));
  }
  if (!s.sorteados) o.sorteados = jogados();
  for (const k of ["rounds", "enabled", "extra", "nao", "nomes", "pool", "sound"]) delete o[k];
  return o;
}
// Fechou o app no meio de "Novo torneio"? O anterior volta inteiro.
const volta = salvo.S?.phase === "novo" && salvo.ant;
let S = migra(volta ? JSON.parse(salvo.ant.S) : salvo.S || {}),
  H = (volta ? salvo.ant.H : salvo.H) || [],
  ANT = null, // torneio anterior {S, H}, guardado até o novo começar
  SOM = salvo.som ?? salvo.S?.sound ?? true,
  KNOWN = salvo.known || [],
  tela = "inicio",
  foco = null,
  aba = null;
// Está na lista de jogos (não foi tirado e tem versus)?
const existe = id => GAMES.some(g => g.id === id);
// Ligados que ainda não saíram. Calculado na hora, então mexer na biblioteca, perder o cartão SD ou
// desfazer nunca deixa a roleta diferente do que as telas mostram.
const naoSairam = () => {
  const saiu = new Set(S.saiu.map(id => G[id].id));
  return ligados()
    .map(g => g.id)
    .filter(id => !saiu.has(id));
};
// O que pode ser sorteado agora: os que não saíram, menos os gêneros que chegaram ao limite escolhido.
const cabeNoLimite = () => {
  const n = {};
  for (const id of S.sorteados) n[G[id].genero] = (n[G[id].genero] || 0) + 1;
  return id => (n[G[id].genero] || 0) < (S.opts.lim[G[id].genero] || Infinity);
};
const roleta = () => naoSairam().filter(cabeNoLimite());
// Grava tudo no disco. Se falhar, mostra um aviso que fica até conseguir.
function save() {
  const ok = mgt.save(JSON.stringify({ S, H, known: KNOWN, bib: B, som: SOM, ant: ANT }));
  $("#naoSalvou").classList.toggle("hidden", ok !== false);
}
// Tira uma foto do torneio antes de mudar algo, para o Desfazer.
function snap() {
  H.push(JSON.stringify(S));
  // até 40 passos ou 2 MB: num campeonato enorme, salvar tudo a cada toque ficaria lento
  let tam = H.reduce((n, x) => n + x.length, 0);
  while (H.length > 40 || (H.length > 8 && tam > 2e6)) tam -= H.shift().length;
}
const $ = s => document.querySelector(s);
// Todo texto digitado por alguém passa por aqui antes de virar HTML.
const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Textos fixos do index.html: data-tx="area.nome" enche o elemento; data-tx-title="area.nome", o atributo title.
document.documentElement.lang = TX.idioma;
for (const e of document.querySelectorAll("*"))
  for (const a of [...e.attributes]) {
    if (!a.name.startsWith("data-tx")) continue;
    const texto = a.value.split(".").reduce((o, k) => o[k], TX);
    if (a.name === "data-tx") e.textContent = texto;
    else e.setAttribute(a.name.slice(8), texto);
  }
// Nome do jogador, ou null para folga e "a definir".
const pname = x => (x == null || x < 0 ? null : S.players[x]);
// Tamanho de letra em que a maior palavra do nome cabe na largura, para não quebrar no meio.
const letra = (nome, max, largura) => {
  // letra japonesa é mais larga, mas quebra em qualquer lugar: bastam quatro por linha
  const conta = p => ([...p].some(c => c > "\u2e80") ? Math.min([...p].length, 4) * 1.35 : p.length),
    maior = Math.max(...nome.split(/\s+/).map(conta), 1);
  return `font-size:${Math.max(16, Math.min(max, Math.floor(largura / (maior * 0.76))))}px`;
};
// Valor de um nome do começo do style.css: estilo("ouro") = "#ffc93c".
const estilo = nome =>
  getComputedStyle(document.documentElement)
    .getPropertyValue("--" + nome)
    .trim();
let infoMsg = ""; // andamento da busca na internet, mostrado no início e em Meus jogos

/* ===================== capas ===================== */
// Logo do jogo, ou o nome quando não há logo.
const titulo = g =>
  g.logo
    ? `<h2><img class="logo" src="${esc(g.logo)}" alt="${esc(g.nome)}"></h2>`
    : `<h2 class="${g.nome.length > 24 ? "longo" : ""}">${esc(g.nome)}</h2>`;
// Mistura a cor com o fundo, para o nome em branco ser legível sobre qualquer uma da paleta.
function escura(cor) {
  const h = /^#[0-9a-f]{6}$/i.test(cor) ? cor : "#6c5ce7",
    fundo = [1, 3, 5].map(i => parseInt(estilo("campo").slice(i, i + 2), 16));
  return `rgb(${fundo.map((f, i) => Math.round(parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) * 0.55 + f * 0.45)).join(",")})`;
}
// Capa larga usada na máquina de sorteio e no painel.
function tile(g) {
  if (g.emoji)
    return `<div class="tile phys" style="background:linear-gradient(135deg,${escura(g.cor)},var(--campo))"><div><div class="emo">${esc(g.emoji)}</div><div class="pn">${esc(g.nome)}</div></div></div>`;
  const src = esc((g.cover || "icon.png").replace(/'/g, "%27"));
  return `<div class="tile"><div class="blur" style="background-image:url('${src}')"></div><img src="${src}" alt="" loading="lazy"></div>`;
}

// Cartão do jogo no painel da partida. Sem a capa quando há logo, botões ou dica, para caber tudo sem rolar.
function gameCard(g) {
  return `<div class="gcard">${g.logo || avisos(g) ? "" : tile(g)}<div class="body">${titulo(g)}
    <span class="tag ${g.emoji ? "phys" : ""}">${g.logo ? esc(g.nome) + " · " : ""}${esc(g.plat)}</span>
    <ul class="rules">${regrasDe(g, S.opts)
      .map(r => `<li>${esc(r)}</li>`)
      .join("")}</ul>${avisos(g)}</div></div>`;
}
// Botões do jogo (se a regra mandar mostrar) e a dica.
const avisos = g =>
  (S.opts.ctl && g.ctl ? `<div class="ctl">🎮 ${esc(g.ctl)}</div>` : "") +
  (g.dica ? `<div class="tip">⚠️ ${esc(g.dica)}</div>` : "");

/* ===================== navegação entre telas ===================== */
// Há um torneio começado (mesmo que já encerrado)?
const emJogo = () => S.phase === "tour" && !!S.T;
// Está nas etapas de um novo torneio?
const montando = () => PASSOS.includes(tela) && S.phase === "novo";
// Onde o cursor estava em cada tela, para voltar ao mesmo lugar.
const ultimo = {};
// Troca de tela e recoloca o cursor.
function irPara(t) {
  ultimo[tela] = curKey;
  tela = t;
  cur?.classList.remove("cur");
  cur = null;
  curKey = null;
  render();
  const e = ultimo[t] && t !== "tour" && t !== "inicio" && $(ultimo[t]);
  if (document.body.classList.contains("pad")) {
    if (e && items().includes(e)) setCur(e);
    else fixCur();
  }
}
// Botão B: etapa anterior ou tela de onde a pessoa veio.
function voltar() {
  if (tela === "inicio") return;
  if (montando()) {
    const i = PASSOS.indexOf(tela);
    if (i > 0) return irPara(PASSOS[i - 1]);
    S.phase = "setup";
    if (ANT) {
      S = migra(JSON.parse(ANT.S));
      H = ANT.H;
      ANT = null;
    }
    save();
    return irPara("inicio");
  }
  irPara(tela === "jogos" && emJogo() && vindoDoTorneio ? "tour" : "inicio");
}
// "Meus jogos" foi aberta pelo botão Roleta do torneio?
let vindoDoTorneio = false;
// Dá para entrar nesta etapa com os jogadores e o formato de agora?
function podeIr(t) {
  return (
    t === "jogadores" ||
    (t === "formato" && S.players.length >= 2) ||
    (t === "jogos" && S.players.length >= F.TIPOS[S.opts.formato].min)
  );
}
// L1/R1: etapa ao montar, aba durante o torneio.
function trocaAba(d) {
  // L1/R1
  if (montando()) {
    const t = PASSOS[PASSOS.indexOf(tela) + d];
    if (t && podeIr(t)) irPara(t);
    else if (t) flash(t === "formato" ? TX.topo.faltaJogador : TX.topo.faltaFormato);
    return;
  }
  if (tela === "tour") {
    const a = abasDoTorneio();
    if (a.length < 2) return;
    const i = a.findIndex(x => x.k === aba);
    aba = a[(i + d + a.length) % a.length].k;
    abaFixa = true;
    renderQuadro();
  }
}
const temAbas = () => montando() || (tela === "tour" && abasDoTorneio().length > 1);
$("#bVolta").onclick = voltar;
// Desenha o topo e a tela atual. Chamada depois de toda mudança.
function render() {
  TELAS.forEach(t => $("#" + t).classList.toggle("hidden", t !== tela));
  document.body.dataset.tela = tela;
  $("#topo").classList.toggle("hidden", tela === "inicio");
  $("#titulo").textContent =
    {
      jogadores: montando() ? "" : TX.topo.jogadores,
      formato: "",
      jogos: montando() ? "" : emJogo() && vindoDoTorneio ? TX.topo.roletaDoTorneio : TX.topo.meusJogos,
      tour: emJogo() ? F.TIPOS[S.T.tipo].nome : "",
      ajustes: TX.topo.ajustes,
    }[tela] || "";
  $("#passos").innerHTML = montando()
    ? `<kbd>L1</kbd>${PASSOS.map((p, i) => `<button class="passo ${p === tela ? "on" : ""}" data-go="${p}" ${podeIr(p) ? "" : "disabled"}><i>${i + 1}</i>${TX.topo[p]}</button>`).join("")}<kbd>R1</kbd>`
    : "";
  $("#passos")
    .querySelectorAll("[data-go]")
    .forEach(b => (b.onclick = () => irPara(b.dataset.go)));
  const A = $("#acoes");
  A.innerHTML = montando()
    ? tela === "jogos"
      ? `<button id="bStart" class="gold" data-start="ir" ${ligados().length ? "" : "disabled"}>${TX.topo.comecar}</button>`
      : `<button id="bProx" class="gold" data-start="ir" ${podeIr(PASSOS[PASSOS.indexOf(tela) + 1]) ? "" : "disabled"}>${TX.comum.continuar}</button>`
    : tela === "tour"
      ? `<button class="hbtn" id="bPool">${TX.topo.roleta(roleta().length)}</button><button class="hbtn" id="bUndo" ${H.length ? "" : "disabled"}>${TX.topo.desfazer}</button>`
      : "";
  if ($("#bStart")) $("#bStart").onclick = comecar;
  if ($("#bProx")) $("#bProx").onclick = () => irPara(PASSOS[PASSOS.indexOf(tela) + 1]);
  if ($("#bPool"))
    $("#bPool").onclick = () => {
      vindoDoTorneio = true;
      irPara("jogos");
    };
  if ($("#bUndo")) $("#bUndo").onclick = desfazer;
  ({
    inicio: renderInicio,
    jogadores: renderJogadores,
    formato: renderFormato,
    jogos: renderJogos,
    tour: renderTour,
    ajustes: renderAjustes,
  })[tela]();
  hints();
}

/* ===================== janelas ===================== */
// Janela por cima da tela.
function modal(html, fechar = TX.comum.fechar) {
  $("#modalBox").innerHTML = html + `<div class="rodape"><button id="bMClose">${fechar}</button></div>`;
  $("#modal").classList.remove("hidden");
  $("#bMClose").onclick = fechaModal;
}
function fechaModal() {
  $("#modal").classList.add("hidden");
  render();
}
$("#modal").onclick = e => {
  if (e.target.id === "modal") $("#bMClose").click();
};

/* ===================== aviso rápido ===================== */
// Aviso amarelo que some sozinho.
let ft;
function flash(t) {
  let el = $("#flash");
  if (!el) {
    el = document.createElement("div");
    el.id = "flash";
    document.body.appendChild(el);
  }
  el.textContent = t;
  el.style.display = "block";
  clearTimeout(ft);
  ft = setTimeout(() => (el.style.display = "none"), parseFloat(estilo("tempo-aviso")) * 1000);
}
