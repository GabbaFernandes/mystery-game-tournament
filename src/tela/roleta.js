/* Máquina de sorteio, sons e festa do campeão. */

/* ===================== máquina de sorteio ===================== */
let spinning = false,
  onDone = null,
  slotPick = null,
  slotPool = null;
// Altura de cada capa na fita.
const CELL = parseInt(estilo("maq-capa"));
// Para a fita, já parada, com a capa do meio na janela.
function poeFita(s, ids) {
  s.style.transition = "none";
  s.style.transform = `translateY(-${CELL}px)`;
  s.innerHTML = ids.map(id => cell(G[id])).join("");
}
// Abre a máquina. O jogo já foi escolhido; a animação só revela. cb roda ao fechar a revelação.
function openSlot(pool, pick, cb) {
  slotPick = pick;
  slotPool = pool;
  onDone = cb;
  $("#slotOv").classList.remove("hidden");
  $("#slotOv").classList.remove("deu");
  $("#reveal").classList.add("hidden");
  $("#jackpot").classList.remove("show");
  $("#lever").classList.remove("pulled");
  $("#bPull").disabled = false;
  $("#bSlotClose").disabled = false;
  document.querySelectorAll(".strip").forEach(s => {
    poeFita(
      s,
      [0, 0, 0].map(() => pool[(Math.random() * pool.length) | 0]),
    );
  });
}
function cell(g) {
  return `<div class="cell">${tile(g)}<div class="cn">${esc(g.nome)}</div></div>`;
}
// Gira as três fitas, que param uma de cada vez no jogo escolhido.
function pull() {
  if (spinning || !slotPick) return;
  spinning = true;
  $("#lever").classList.add("pulled");
  setTimeout(() => $("#lever").classList.remove("pulled"), 450);
  $("#bPull").disabled = true;
  $("#bSlotClose").disabled = true;
  $("#machine").classList.add("spinning");
  const durs = [2600, 3300, 4000];
  const strips = [...document.querySelectorAll(".strip")];
  strips.forEach((s, ri) => {
    const first = s.innerHTML,
      n = 18 + ri * 7,
      cells = [first];
    let prev = null;
    for (let k = 0; k < n; k++) {
      let id;
      do {
        id = slotPool[(Math.random() * slotPool.length) | 0];
      } while (slotPool.length > 2 && (id === prev || (id === slotPick && k > n - 3)));
      prev = id;
      cells.push(cell(G[id]));
    }
    cells.push(cell(G[slotPick]), cell(G[slotPool[(Math.random() * slotPool.length) | 0]]));
    s.innerHTML = cells.join("");
    s.style.transition = "none";
    s.style.transform = `translateY(-${CELL}px)`;
    void s.offsetHeight;
    s.style.transition = `transform ${durs[ri]}ms cubic-bezier(.15,.55,.12,1)`;
    s.style.transform = `translateY(-${(n + 3) * CELL}px)`;
    setTimeout(() => beep(520 + ri * 120, 0.09, "square", 0.08), durs[ri]);
  });
  tickLoop(durs[2]);
  setTimeout(() => {
    $("#machine").classList.remove("spinning");
    $("#jackpot").classList.add("show");
    fanfare();
    setTimeout(() => {
      spinning = false;
      showReveal();
    }, 1500);
  }, durs[2] + 150);
}
// Mostra o jogo sorteado com as regras.
function showReveal() {
  const g = G[slotPick];
  $("#slotOv").classList.add("deu");
  document.querySelectorAll(".strip").forEach(s => {
    const vizinho = () => slotPool[(Math.random() * slotPool.length) | 0];
    poeFita(s, [vizinho(), slotPick, vizinho()]);
  });
  const r = $("#reveal");
  r.classList.remove("hidden");
  r.innerHTML = `<div class="body"><div class="sub">${S.opts.mode === "round" ? (emRodadas() ? TX.sorteio.daRodada : TX.sorteio.daFase) : TX.sorteio.oJogo}</div>${titulo(g)}
    <span class="tag ${g.emoji ? "phys" : ""}">${g.logo ? esc(g.nome) + " · " : ""}${esc(g.plat)}</span>
    <ul class="rules">${regrasDe(g, S.opts)
      .map(x => `<li>${esc(x)}</li>`)
      .join("")}</ul>${avisos(g)}
    <div class="row solto">${link(g) ? `<a class="open" href="${link(g)}">${TX.comum.abrirNaSteam}</a>` : ""}<button class="gold big" id="bGo">${TX.sorteio.bora}</button></div></div>`;
  const done = () => {
    $("#slotOv").classList.add("hidden");
    const cb = onDone;
    onDone = null;
    slotPick = null;
    cb && cb();
  };
  $("#bGo").onclick = done;
  r.querySelector("a.open")?.addEventListener("click", () => setTimeout(done)); // logo depois de chamar a Steam
}
$("#lever").onclick = pull;
$("#bPull").onclick = pull;
$("#bSlotClose").onclick = () => {
  if (spinning) return;
  $("#slotOv").classList.add("hidden");
  onDone = null;
  slotPick = null;
};

/* ===================== som ===================== */
let AC = null;
// O áudio só pode ser criado depois de um gesto da pessoa.
function ac() {
  if (!AC)
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch {}
  return AC;
}
// Toca uma nota: frequência, duração, timbre, volume e atraso.
function beep(f, d, type = "sine", vol = 0.06, when = 0) {
  if (!SOM) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(),
    g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.02);
}
// Avisos do tempo, feitos para serem ouvidos por cima do jogo: 1 gongo faltando 1 minuto; no fim, despertador e 3 gongos.
function avisoTempo(fim) {
  const a = SOM && ac();
  if (a) tocaAviso(a, fim);
}
// Separado do áudio de verdade para dar para medir o volume num teste.
function tocaAviso(a, fim) {
  // satura e comprime: sobe o volume médio sem estourar
  const entra = a.createGain(),
    satura = a.createWaveShaper(),
    comp = a.createDynamicsCompressor(),
    sai = a.createGain();
  entra.gain.value = 0.6;
  satura.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.5));
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  sai.gain.value = 0.6;
  entra.connect(satura).connect(comp).connect(sai).connect(a.destination);
  const nota = (f, vol, t, sobe, dura, tipo = "sine") => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f * 1.015, t); // o metal desafina um pouco depois da batida
    o.frequency.exponentialRampToValueAtTime(f, t + 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + sobe);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(entra);
    o.start(t);
    o.stop(t + dura + 0.05);
  };
  const gongo = t => {
    // parciais desafinados entre si, como num gongo; os agudos entram depois e somem antes.
    // Quase tudo acima de 150 Hz, porque a caixa do Deck não reproduz grave.
    for (const [r, vol, sobe, dura] of [
      [1, 0.5, 0.01, 4.5],
      [1.005, 0.4, 0.01, 4.5],
      [1.48, 0.4, 0.015, 3.8],
      [2.03, 0.4, 0.03, 3.4],
      [2.74, 0.35, 0.06, 2.8],
      [3.41, 0.3, 0.1, 2.4],
      [4.63, 0.22, 0.14, 2],
      [6.27, 0.16, 0.18, 1.5],
      [8.9, 0.1, 0.2, 1.1],
    ])
      nota(155 * r, vol, t, sobe, dura);
    // a pancada da baqueta
    const n = a.createBuffer(1, a.sampleRate * 0.12, a.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const b = a.createBufferSource(),
      f = a.createBiquadFilter();
    b.buffer = n;
    f.type = "lowpass";
    f.frequency.value = 1400;
    b.connect(f).connect(entra);
    b.start(t);
  };
  const t = a.currentTime + 0.05;
  if (!fim) return gongo(t);
  // despertador de corda: duas campainhas batidas 24 vezes por segundo
  for (let i = 0; i < 36; i++) nota(i % 2 ? 2350 : 1980, 0.45, t + i / 24, 0.002, 0.09, "triangle");
  for (const k of [1.6, 2.9, 4.2]) gongo(t + k);
}
// Cliques da roleta, cada vez mais lentos.
function tickLoop(total) {
  const t0 = performance.now();
  (function tk() {
    const el = performance.now() - t0;
    if (el > total) return;
    beep(900, 0.025, "square", 0.03);
    const p = el / total;
    setTimeout(tk, 40 + p * p * 260);
  })();
}
function fanfare() {
  [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.35, "triangle", 0.08, i * 0.12));
  beep(1319, 0.7, "triangle", 0.07, 0.5);
}

/* ===================== campeão / confete ===================== */
// Tela de campeão.
function champion() {
  const T = S.T;
  $("#champName").textContent = pname(T.camp);
  $("#champName").style = letra(pname(T.camp), 96, 740);
  $("#champSub").textContent =
    `${TX.torneio.vice(pname(F.vice(T)))} · ${F.TIPOS[T.tipo].nome} · ${TX.comum.jogadores(S.players.length)} · ${TX.sorteio.disputados(T.ms.reduce((s, m) => s + m.games.length, 0))}`;
  $("#champ").classList.remove("hidden");
  confetti();
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => beep(f, 0.4, "triangle", 0.08, i * 0.15));
}
$("#bChampClose").onclick = () => {
  $("#champ").classList.add("hidden");
};
$("#bChampDeNovo").onclick = champion;
// Confete por 9 segundos. Festejar de novo recomeça: a festa anterior para.
let festa = 0;
function confetti() {
  const esta = ++festa;
  const c = $("#confetti");
  c.classList.remove("hidden");
  const x = c.getContext("2d");
  c.width = innerWidth;
  c.height = innerHeight;
  const cols = ["ouro", "rosa", "ciano", "verde", "branco", "maq-lata"].map(estilo);
  const P = Array.from({ length: 220 }, () => ({
    x: Math.random() * c.width,
    y: -20 - Math.random() * c.height,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    r: Math.random() * 6.28,
    vr: (Math.random() - 0.5) * 0.3,
    s: 6 + Math.random() * 8,
    c: cols[(Math.random() * cols.length) | 0],
  }));
  const t0 = performance.now();
  (function f() {
    if (esta !== festa) return;
    const el = performance.now() - t0;
    x.clearRect(0, 0, c.width, c.height);
    P.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      if (p.y > c.height + 20 && el < 5000) {
        p.y = -20;
        p.x = Math.random() * c.width;
      }
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      x.restore();
    });
    if (el < 9000) requestAnimationFrame(f);
    else c.classList.add("hidden");
  })();
}
