/* Navegação por controle e teclado, diálogos, teclado na tela e trava durante o jogo. */
const q = s => document.querySelector(s),
  shown = el => el && !el.classList.contains("hidden");
const SEL = "button:not(.lapis):not(.hbtn[aria-label]),a.open,.gpick,.pitem,#nameIn,#lever";

/* ---------- controles ---------- */
// Linux: lidos pelo pads-linux.js. Windows: pelo navegador. Pela Steam cada um aparece duas vezes: fica só o virtual.
let nativos = [];
mgt.onPads(l => {
  nativos = l.map(p => ({
    index: p.index,
    id: p.id,
    mapping: "standard",
    axes: p.axes,
    buttons: p.b.map(x => ({ pressed: x })),
  }));
});
// Controles de agora, no mesmo formato no Linux e no Windows.
function pads() {
  if (mgt.linux) return nativos;
  const all = Array.from(navigator.getGamepads()).filter(g => g && g.connected);
  const v = all.filter(g => /28de/i.test(g.id) && /11ff/i.test(g.id));
  return v.length ? v : all;
}
// Traduz o controle para ações. Aceita direcional e analógico.
function readPad(g) {
  const b = i => !!g.buttons[i]?.pressed,
    ax = i => g.axes[i] || 0,
    std = g.mapping === "standard";
  const hx = std ? 0 : ax(6),
    hy = std ? 0 : ax(7),
    x = ax(0),
    y = ax(1),
    st = std ? 9 : 7;
  return {
    A: b(0),
    B: b(1),
    X: b(2),
    L1: b(4),
    R1: b(5),
    start: b(st),
    left: (std && b(14)) || hx < -0.5 || x < -0.6,
    right: (std && b(15)) || hx > 0.5 || x > 0.6,
    up: (std && b(12)) || hy < -0.5 || y < -0.6,
    down: (std && b(13)) || hy > 0.5 || y > 0.6,
  };
}

/* ---------- onde o cursor pode andar ---------- */
// Janelas, da que fica por cima para a de baixo. Só a de cima recebe o cursor.
const LAYERS = ["#lock", "#ask", "#kb", "#modal", "#slotOv", "#champ"];
const layer = () => LAYERS.map(q).find(shown) || document.body;
// Tudo que o cursor alcança agora.
function items() {
  const l = layer();
  return perto([...l.querySelectorAll(SEL)]).filter(
    e =>
      !e.disabled &&
      e.getClientRects().length &&
      (l !== document.body || !e.closest(".modal,#slotOv,#champ")),
  );
}
// Com milhares de jogos na grade, medir todos a cada passo deixa o controle lento: bastam os cartões em volta do cursor
// (ou os primeiros, se ele está fora da grade). 80 são várias linhas, mesmo numa tela larga.
const PERTO = 80;
function perto(l) {
  if (l.length < PERTO * 3) return l;
  const g = l.filter(e => e.matches(".gpick")),
    aqui = cur?.isConnected ? cur : curKey && q(curKey),
    i = Math.max(0, g.indexOf(aqui)),
    ficam = new Set(g.slice(Math.max(0, i - PERTO), i + PERTO + 1));
  return l.filter(e => ficam.has(e) || !e.matches(".gpick"));
}
// Onde o cursor começa em cada tela, por ordem de preferência.
const DEF = [
  "#lockB",
  "#askN",
  "#kbK button",
  ".esc.on",
  ".esc",
  '[data-e="nome"]',
  ".pitem",
  ".box [data-d]",
  "#bGo1",
  "#bDeNovo",
  "#bConfere",
  "#bReler",
  "#bImporta",
  "[data-pi]",
  "#bMClose",
  "#bPull:not(:disabled)",
  "#reveal:not(.hidden) a.open",
  "#bGo",
  "#bChampClose",
  "#bCont",
  "#bNew",
  "#bAdd",
  ".fcard.on",
  ".gpick",
  "#bDraw",
  "#side a.open",
  "[data-w]",
  "#bShowChamp",
  "#bPads",
];
// Seletor que reencontra o mesmo item depois de a tela ser redesenhada.
const keyOf = e =>
  e.id
    ? "#" + e.id
    : [
        "g",
        "w",
        "rm",
        "kn",
        "k",
        "d",
        "rp",
        "sim",
        "nao",
        "m",
        "v",
        "go",
        "fm",
        "lg",
        "pk",
        "pi",
        "fil",
        "fx",
        "cor",
        "e",
        "ls",
        "la",
      ]
        .filter(k => e.dataset[k] !== undefined)
        .map(k => `[data-${k}="${CSS.escape(e.dataset[k])}"]`)[0] || (e.matches("a.open") ? "a.open" : null);
let cur = null,
  curKey = null,
  curBox = null,
  curLayer = null;
// rola só as áreas de rolagem (nunca a página). No primeiro item vai até o topo, no último até o fim, para título e textos voltarem
function mostra(e) {
  const its = items();
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const c = getComputedStyle(p),
      v = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1,
      h = /auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1;
    if (!v && !h) continue;
    const r = p.getBoundingClientRect(),
      b = e.getBoundingClientRect(),
      irm = its.filter(x => p.contains(x)).map(x => x.getBoundingClientRect()),
      M = 48;
    if (v) {
      if (b.bottom - r.top + p.scrollTop < p.clientHeight - 12)
        p.scrollTop = 0; // cabe com tudo no topo
      else if (
        b.bottom >= Math.max(...irm.map(x => x.bottom)) - 4 &&
        p.scrollHeight - (b.top - r.top + p.scrollTop) < p.clientHeight
      )
        p.scrollTop = p.scrollHeight;
      else if (b.top < r.top + M) p.scrollTop -= r.top + M - b.top;
      else if (b.bottom > r.bottom - M) p.scrollTop += b.bottom - r.bottom + M;
    }
    if (h) {
      if (b.left < r.left + M) p.scrollLeft -= r.left + M - b.left;
      else if (b.right > r.right - M) p.scrollLeft += b.right - r.right + M;
    }
  }
  document.scrollingElement.scrollTop = 0;
  document.body.scrollTop = 0;
}
// Põe o cursor no item.
function setCur(e, scroll = true) {
  if (cur && cur !== e) {
    cur.classList.remove("cur");
    cur.style.removeProperty("--h");
  }
  cur = e;
  if (!e) return;
  e.classList.add("cur");
  curKey = keyOf(e);
  curLayer = layer();
  if (scroll) mostra(e);
  curBox = e.getBoundingClientRect();
  hints();
}
function fixCur() {
  // a tela redesenha o tempo todo: reencontra o item, ou o mais perto dele
  const it = items(),
    l = layer();
  if (cur && it.includes(cur) && l === curLayer) return;
  let e = null;
  if (l === curLayer && curKey) e = it.find(x => x.matches(curKey));
  if (!e && l === curLayer && curBox && l.id && l.id !== "slotOv") {
    const d = x => {
      const r = x.getBoundingClientRect();
      return Math.hypot(r.x - curBox.x, r.y - curBox.y);
    };
    e = it.slice().sort((a, b) => d(a) - d(b))[0];
  }
  if (!e)
    for (const s of DEF) {
      e = it.find(x => x.matches(s));
      if (e) break;
    }
  setCur(e || it[0] || null);
}
// Anda para o vizinho mais próximo na direção: conta a distância e o quanto está desalinhado.
function move(d) {
  fixCur();
  if (!cur) return;
  const a = cur.getBoundingClientRect(),
    H = d === "left" || d === "right",
    sg = d === "right" || d === "down" ? 1 : -1;
  let best = null,
    bs = 1e9;
  for (const e of items()) {
    if (e === cur) continue;
    const b = e.getBoundingClientRect();
    const c1 = H ? a.x + a.width / 2 : a.y + a.height / 2,
      c2 = H ? b.x + b.width / 2 : b.y + b.height / 2;
    const edge = sg > 0 ? (H ? b.left - a.right : b.top - a.bottom) : H ? a.left - b.right : a.top - b.bottom;
    if ((c2 - c1) * sg <= 2 || edge < -Math.min(H ? a.width : a.height, H ? b.width : b.height) * 0.5)
      continue;
    const gap = H
      ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
      : Math.max(0, b.left - a.right, a.left - b.right);
    // quanto o meio do atual fica fora do candidato: 0 num botão largo logo abaixo, mesmo com os centros longe
    const meio = H ? a.y + a.height / 2 : a.x + a.width / 2;
    const off = H ? Math.max(0, b.top - meio, meio - b.bottom) : Math.max(0, b.left - meio, meio - b.right);
    const s = Math.max(0, edge) + gap * 3 + off * 0.3;
    if (s < bs) {
      bs = s;
      best = e;
    }
  }
  if (best) {
    setCur(best);
    typeof beep === "function" && beep(660, 0.03, "square", 0.015);
  } else if (!H) scrollBy(cur, sg);
}
// Nada naquela direção: rola a área.
function scrollBy(e, sg) {
  for (let p = e.parentElement; p; p = p.parentElement)
    if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
      p.scrollBy({ top: sg * 160, behavior: "smooth" });
      return;
    }
}
// Botão A.
function act() {
  fixCur();
  const e = cur;
  if (!e) return;
  if (e.id === "nameIn") return tecladoNomes();
  e.click();
}
// Botão X.
function editar() {
  if (layer() === document.body && cur?.dataset.g) telaEditar(cur.dataset.g);
}
// Botão B.
function back() {
  const l = layer().id;
  if (l === "ask") q("#askN").click();
  else if (l === "kb") kbDel();
  else if (l === "modal") q("#bMClose").click();
  else if (l === "champ") q("#bChampClose").click();
  else if (l === "slotOv" && !shown(q("#reveal"))) q("#bSlotClose").click();
  else if (!l) voltar();
}
// Botão Start: a ação principal da tela.
function start() {
  const l = layer();
  if (l.id === "kb") return kbOk();
  if (l.id === "slotOv") return (shown(q("#reveal")) ? q("#bGo") : q("#bPull"))?.click();
  if (l !== document.body) return;
  const ir = q("[data-start]");
  if (ir) {
    if (!ir.disabled) ir.click();
    return;
  }
  const b = q("#bDraw") || q("#bCont") || q("#bNew");
  if (b && b.getClientRects().length) setCur(b);
}

/* ---------- leitura dos botões ---------- */
const presos = new Set(); // controles que ainda não soltaram tudo: um pedal ou eixo com defeito não trava os outros
const HOLD = 900,
  prev = new Map();
let rep = null,
  holdA = null,
  holdB = null,
  wait = true;
// Alterna entre cursor de controle e mouse.
function usePad(on) {
  if (document.body.classList.contains("pad") !== on) {
    document.body.classList.toggle("pad", on);
    hints();
  }
}
// Lê os controles a cada quadro e transforma em ações.
function frame() {
  requestAnimationFrame(frame);
  const ps = pads(),
    now = performance.now();
  if (shown(q("#lock")) && opening && (mgt.gamescope || document.hasFocus())) {
    // a Steam não abriu? segurar B desiste. Com o jogo aberto, nada passa
    if (ps.some(g => readPad(g).B)) {
      holdB = holdB || now;
      if (now - holdB > 1500) q("#lockB").click();
    } else holdB = null;
    wait = true;
    return;
  }
  if (shown(q("#lock")) || (!mgt.gamescope && !document.hasFocus())) {
    wait = true;
    rep = holdA = holdB = null;
    return;
  }
  const st = ps.map(g => [g.index, readPad(g)]);
  if (wait) {
    // depois de uma trava, quem está com botão apertado só volta a valer quando soltar
    wait = false;
    prev.clear();
  }
  const hit = {},
    down = {};
  for (const [i, s] of st) {
    const livre = !Object.values(s).some(Boolean);
    if (!prev.has(i)) presos.add(i); // controle novo, ou primeira leitura depois da trava
    if (livre) presos.delete(i);
    if (presos.has(i)) {
      prev.set(i, {});
      continue;
    }
    const p = prev.get(i) || {};
    for (const k in s) {
      if (s[k]) {
        down[k] = true;
        if (!p[k]) hit[k] = true;
      }
    }
    prev.set(i, s);
  }
  if (Object.keys(hit).length) usePad(true);
  if (!document.body.classList.contains("pad")) return;
  fixCur();
  const testing = shown(q("#modal")) && q("#padList") && layer().id === "modal";
  if (testing) {
    // no teste de controles só vale segurar B
    if (down.B) {
      holdB = holdB || now;
      if (now - holdB > HOLD) {
        holdB = null;
        wait = true;
        q("#bMClose").click();
      }
    } else holdB = null;
    return;
  }
  for (const d of ["up", "down", "left", "right"])
    if (hit[d]) {
      move(d);
      rep = { d, t: now + 380 };
      break;
    }
  if (rep) {
    if (!down[rep.d]) rep = null;
    else if (now >= rep.t) {
      move(rep.d);
      rep.t = now + 95;
    }
  }
  if (hit.A) {
    if (cur?.dataset.hold !== undefined) holdA = { e: cur, t: now };
    else act();
  }
  if (holdA) {
    if (!down.A || cur !== holdA.e) {
      if (cur === holdA.e && now - holdA.t < 350 && typeof flash === "function") flash(TX.rodape.segureA);
      holdA.e.style.removeProperty("--h");
      holdA = null;
    } else {
      const f = Math.min(1, (now - holdA.t) / HOLD);
      holdA.e.style.setProperty("--h", f);
      if (f === 1) {
        const e = holdA.e;
        holdA = null;
        wait = true;
        e.style.removeProperty("--h");
        e.dispatchEvent(new CustomEvent("click", { detail: "segurou", bubbles: true }));
      }
    }
  }
  if (hit.B) back();
  if (hit.start) start();
  if (hit.X) editar();
  if ((hit.L1 || hit.R1) && layer() === document.body) trocaAba(hit.R1 ? 1 : -1);
}

/* ---------- mouse e teclado continuam valendo ---------- */
addEventListener("mousemove", e => {
  if (e.movementX || e.movementY) usePad(false);
});
addEventListener("keydown", e => {
  if (e.isComposing) return; // escrevendo em japonês, o Enter escolhe a palavra
  if (shown(q("#lock"))) return;
  const l = layer().id;
  if (l === "kb") {
    if (e.key === "Enter") kbSetas && cur ? act() : kbOk();
    else if (e.key === "Backspace") kbDel();
    else if (e.key === "Escape") kbClose();
    else if (e.key.length === 1) {
      kbSetas = false;
      kbAdd(e.key, !!kbV);
    } else {
      if (e.key.startsWith("Arrow")) kbSetas = true;
      return arrows(e);
    }
    e.preventDefault();
    return;
  }
  if (document.activeElement?.id === "nameIn" && !["ArrowUp", "ArrowDown", "Escape"].includes(e.key)) return;
  if (e.key === "Escape") {
    document.activeElement?.blur();
    back();
    return;
  }
  if (e.key === "Enter" || e.code === "Space") {
    e.preventDefault();
    if (e.repeat) return;
    if (!document.body.classList.contains("pad")) {
      usePad(true);
      setCur(null);
      curKey = null;
    }
    act();
    return;
  }
  arrows(e);
});
function arrows(e) {
  const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
  if (!d) return;
  e.preventDefault();
  document.activeElement?.blur();
  usePad(true);
  move(d);
}

/* ---------- dica no rodape ---------- */
// Rodapé com o que cada botão faz agora.
function hints() {
  const l = layer().id,
    R = TX.rodape,
    h = [["✥", R.andar]];
  if (l === "lock") h.length = 0;
  else if (q("#padList") && l === "modal") h.splice(0, 1, ["B ○", R.segureSair]);
  else if (l === "kb") h.push(["A ✕", R.digitar], ["B ○", R.apagar], ["Start", R.pronto]);
  else {
    h.push([
      "A ✕",
      cur?.dataset?.hold !== undefined ? R.segureVenceu : cur?.dataset?.g ? R.ligarDesligar : R.confirmar,
    ]);
    if (!l && cur?.dataset?.g) h.push(["X □", TX.comum.editar]);
    if (l ? !(l === "slotOv" && shown(q("#reveal"))) : tela !== "inicio") h.push(["B ○", TX.comum.voltar]);
    if (!l && temAbas()) h.push(["L1 R1", tela === "tour" ? R.trocarAba : R.trocarEtapa]);
    if (!l && q("[data-start]:not(:disabled)"))
      h.push(["Start", tela === "jogos" ? R.comecar : TX.comum.continuar]);
  }
  const t = h.map(([k, v]) => `<span><b>${k}</b>${v}</span>`).join("");
  if (q("#hints").innerHTML !== t) q("#hints").innerHTML = t;
}

/* ---------- pergunta ---------- */
// Pergunta sim ou não. safe = o cursor já começa no sim.
function ask(text, yes, safe) {
  return new Promise(ok => {
    q("#askT").textContent = text;
    q("#askY").textContent = yes;
    q("#ask").classList.remove("hidden");
    const end = v => {
      q("#ask").classList.add("hidden");
      ok(v);
    };
    q("#askN").onclick = () => end(false);
    q("#askY").onclick = () => end(true);
    fixCur();
    if (safe) setCur(q("#askY"));
  });
}

/* ---------- teclado na tela ---------- */
let kbSetas = false; // andou pelas teclas da tela com as setas: Enter aperta a tecla em vez de concluir
let kbV = "",
  kbPag = 0, // página de letras: o japonês tem três
  kbO = {}; // kbO: rotulo, valor, max, sugere(), ok(v), nomes (cada palavra com maiúscula, e continua aberto para o próximo)
// Abre o teclado na tela. Ver kbO.
function openKb(o) {
  kbO = o;
  kbV = o.valor || "";
  kbSetas = false;
  q("#nameIn").blur();
  kbPag = 0;
  q("#kbL").textContent = o.rotulo;
  kbTeclas();
  q("#kb").classList.remove("hidden");
  kbDraw();
  kbInicio();
}
const kbInicio = () => {
  if (document.body.classList.contains("pad")) setCur(q(`#kbK [data-k="${TX.teclado.inicio}"]`));
};
// As teclas da página de agora. Com mais de uma, há o botão da próxima e o que muda a última letra (か → が).
function kbTeclas() {
  const o = kbO,
    P = TX.teclado.paginas,
    muda = P.length > 1;
  q("#kbK").innerHTML =
    [...P[kbPag].teclas].map(k => `<button data-k="${esc(k)}">${esc(k)}</button>`).join("") +
    (muda
      ? `<button data-k="troca">${TX.teclado.troca}</button><button data-k="pagina">${P[(kbPag + 1) % P.length].nome}</button>`
      : "") +
    `<button class="${o.nomes || muda ? "w2" : "w4"}" data-k=" ">${TX.teclado.espaco}</button><button data-k="del">⌫</button>${o.nomes ? `<button class="w2" data-k="nick">${TX.teclado.apelido}</button>` : ""}<button class="w2 gold" data-k="ok">${TX.comum.pronto}</button>`;
}
function kbDraw() {
  q("#kbT").innerHTML = kbV ? esc(kbV) + "<i>|</i>" : "<i>|</i>";
  q("#kbKnown").innerHTML = (kbO.sugere?.() || [])
    .map(n => `<button data-n="${esc(n)}">${esc(n)}</button>`)
    .join("");
  hints();
}
function kbAdd(c, exato) {
  if ([...kbV].length < (kbO.max || 24))
    kbV += exato
      ? c
      : !kbV || (kbO.nomes && kbV.endsWith(" ")) || (!kbO.nomes && /(^|[.!?] )[¿¡]$|[.!?] $/.test(kbV))
        ? c.toUpperCase()
        : c.toLowerCase();
  kbDraw();
}
// Passa a última letra para a próxima forma dela: は → ば → ぱ → は.
function kbTroca() {
  const l = [...kbV],
    c = TX.teclado.trocas.find(t => t.includes(l.at(-1)));
  if (!c || !l.length) return;
  l.push(c[(c.indexOf(l.pop()) + 1) % c.length]);
  kbV = l.join("");
  kbDraw();
}
function kbDel() {
  if (!kbV) return kbClose();
  kbV = [...kbV].slice(0, -1).join("");
  kbDraw();
}
function kbClose() {
  q("#kb").classList.add("hidden");
  hints();
}
function kbOk() {
  if (kbO.nomes && !kbV.trim()) return kbClose();
  if (kbO.nomes) {
    const n = S.players.length;
    kbO.ok(kbV);
    if (S.players.length > n) {
      kbV = "";
      kbDraw();
      if (kbPag) {
        kbPag = 0;
        kbTeclas();
      }
      kbInicio();
    }
    return;
  }
  kbClose();
  kbO.ok(kbV);
}
q("#kb").onclick = e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.n !== undefined) {
    kbV = b.dataset.n;
    return kbOk();
  }
  const k = b.dataset.k;
  if (k === "del") kbDel();
  else if (k === "ok") kbOk();
  else if (k === "troca") kbTroca();
  else if (k === "pagina") {
    kbPag = (kbPag + 1) % TX.teclado.paginas.length;
    kbTeclas();
    if (document.body.classList.contains("pad")) setCur(q('#kbK [data-k="pagina"]'));
  } else if (k === "nick") {
    const u = new Set(S.players);
    const f = TX.teclado.apelidos.filter(n => !u.has(n));
    kbV = f[(Math.random() * f.length) | 0] || "";
    kbDraw();
  } else kbAdd(k);
};

/* ---------- abrir o jogo e travar o controle até ele fechar ---------- */
addEventListener("load", hints);
let opening = false;
// Trava o app enquanto a Steam abre (op = true, B desiste) ou o jogo roda.
function lock(t, s, op = false) {
  opening = op;
  holdB = null;
  q("#lockT").textContent = t;
  q("#lockS").textContent = s;
  q("#lock").classList.remove("hidden");
  document.body.classList.add("travado");
  hints();
}
function unlock() {
  q("#lock").classList.add("hidden");
  document.body.classList.remove("travado");
  wait = true;
  cur?.classList.remove("cur");
  cur = curKey = null;
  hints();
}
q("#lockB").onclick = () => {
  mgt.unlock();
  unlock();
};
mgt.onGame(st => {
  if (st === "demora") {
    if (opening && shown(q("#lock"))) q("#lockS").textContent = TX.trava.demora;
  } else if (st === "aberto") {
    lock(TX.trava.aberto, TX.trava.abertoTxt);
    if (emJogo()) comecaTempo(atual());
  } else {
    unlock();
    if (st === "fechou" && layer() === document.body && q("[data-w]")) setCur(q("[data-w]"));
    flash(st === "fechou" ? TX.trava.quemVenceu : TX.trava.naoAbriu);
  }
});
document.addEventListener("click", async e => {
  const a = e.target.closest?.('a[href^="steam://"]');
  if (!a) return;
  e.preventDefault();
  lock(TX.trava.abrindo, TX.trava.abrindoTxt, true);
  if (!(await mgt.launch(a.href.split("/").pop()))) {
    unlock();
    flash(TX.trava.naoChamou);
  }
});
