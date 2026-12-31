/* Regras dos campeonatos, sem nada de tela.
   T={tipo,n,ops,ms:[partidas em ordem de jogo],camp}. Partida: a/b = jogador (numero), null a definir, -1 folga; w = "a"|"b";
   chave: W vencedores/unica, L perdedores, F final, G grupos, S suico, X desempate; pa/pb = de onde vem o jogador ([id,"w"|"l"]). */
const F = (() => {
  const X = typeof TX === "undefined" ? require("../textos/pt-BR.js") : TX, // nos testes, este arquivo roda sozinho
    N = X.partidas;
  const embaralha = a => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const faixa = n => [...Array(n).keys()];
  const TIPOS = {
    elim: { min: 2, ...X.formatos.elim },
    dupla: { min: 3, ...X.formatos.dupla },
    suico: { min: 4, ...X.formatos.suico },
    liga: { min: 3, ...X.formatos.liga },
    copa: { min: 6, ...X.formatos.copa },
  };
  const mk = o => ({ a: null, b: null, w: null, games: [], cur: null, bo: 1, ...o });
  const pot = n => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
  // Nome da fase pelo que falta (1 = a última); antes das oitavas, pelo número dela.
  // Cada partida guarda o nome e de que texto ele veio (tx), para acompanhar a troca de idioma no meio do torneio.
  const escreve = ([k, ...a]) =>
    typeof N[k] === "function" ? N[k](...a.map(x => (Array.isArray(x) ? escreve(x) : x))) : N[k];
  const nome = (...tx) => ({ nome: escreve(tx), tx });
  const renomeia = T => T.ms.forEach(m => m.tx && (m.nome = escreve(m.tx)));
  const nomeFase = (faltam, n) =>
    faltam <= 4 ? nome(["final", "semi", "quartas", "oitavas"][faltam - 1]) : nome("fase", n);
  const get = (T, id) => T.ms.find(m => m.id === id);
  const jog = (m, l) => (l === "w" ? m[m.w] : m[m.w === "a" ? "b" : "a"]);

  // chave de eliminação a partir da 1ª fase já montada: pares=[[a,b]...], tamanho potência de 2
  function chave(pares, pre, ch, ops, final) {
    const R = [pares.map(([a, b], i) => mk({ id: `${pre}1-${i}`, a, b }))];
    while (R.at(-1).length > 1) {
      const p = R.at(-1),
        k = R.length + 1;
      R.push(
        faixa(p.length / 2).map(i =>
          mk({ id: `${pre}${k}-${i}`, pa: [p[2 * i].id, "w"], pb: [p[2 * i + 1].id, "w"] }),
        ),
      );
    }
    R.forEach((r, ri) =>
      r.forEach(m => {
        m.chave = ch;
        m.fase = pre + (ri + 1);
        m.r = ri + 1;
        Object.assign(m, nomeFase(R.length - ri, ri + 1));
        m.bo = final && ri === R.length - 1 ? ops.boFinal : ops.bo;
      }),
    );
    return R;
  }
  function sorteio(js) {
    // espalha as folgas para ninguem folgar contra folga
    const n = js.length,
      m = pot(n) / 2,
      by = pot(n) - n,
      at = new Set(faixa(by).map(k => Math.floor((k * m) / by))),
      o = embaralha(js);
    let k = 0;
    return faixa(m).map(i => (at.has(i) ? [o[k++], -1] : [o[k++], o[k++]]));
  }
  function dupla(n, ops) {
    const W = chave(sorteio(faixa(n)), "W", "W", ops, false),
      k = W.length,
      L = [];
    W.forEach((r, i) =>
      r.forEach(m =>
        Object.assign(m, i === k - 1 && k > 1 ? nome("finalVencedores") : nome("vencedores", i + 1)),
      ),
    );
    if (k > 1) {
      L.push(
        faixa(W[0].length / 2).map(i => mk({ pa: [W[0][2 * i].id, "l"], pb: [W[0][2 * i + 1].id, "l"] })),
      );
      for (let w = 1; w < k; w++) {
        const p = L.at(-1),
          q = W[w].slice();
        const ent =
          w % 2 ? q.reverse() : q.length > 2 ? [...q.slice(q.length / 2), ...q.slice(0, q.length / 2)] : q; // cruza os lados para adiar revanche
        L.push(p.map((m, i) => mk({ de: p, pa: [p[i], "w"], pb: [ent[i].id, "l"] })));
        if (w < k - 1) {
          const z = L.at(-1);
          L.push(faixa(z.length / 2).map(i => mk({ pa: [z[2 * i], "w"], pb: [z[2 * i + 1], "w"] })));
        }
      }
      L.forEach((r, i) =>
        r.forEach((m, j) =>
          Object.assign(m, {
            id: `L${i + 1}-${j}`,
            chave: "L",
            fase: "L" + (i + 1),
            r: i + 1,
            ...(i === L.length - 1 ? nome("finalPerdedores") : nome("perdedores", i + 1)),
          }),
        ),
      );
      L.flat().forEach(m => {
        delete m.de;
        for (const s of ["pa", "pb"]) if (typeof m[s][0] === "object") m[s][0] = m[s][0].id;
        m.bo = ops.bo;
      });
    }
    const f = mk({
      id: "F1",
      chave: "F",
      fase: "F1",
      r: 1,
      ...nome("grandeFinal"),
      bo: ops.boFinal,
      pa: [W[k - 1][0].id, "w"],
      pb: k > 1 ? [L.at(-1)[0].id, "w"] : [W[0][0].id, "l"],
    });
    const ms = [...W[0]];
    if (k > 1) {
      ms.push(...L[0]);
      for (let w = 1; w < k; w++) {
        ms.push(...W[w], ...L[2 * w - 1]);
        if (L[2 * w]) ms.push(...L[2 * w]);
      }
    } // ordem de jogo
    return [...ms, f];
  }
  /* ---------- grupos ---------- */
  function numGrupos(n) {
    const a = Math.ceil(n / 4),
      b = Math.floor(n / 3);
    for (let g = a; g <= b; g++) if (g > 1 && pot(g) === g) return g;
    return Math.max(2, a);
  }
  function rodizio(js) {
    // todos contra todos, metodo do circulo
    const v = js.length % 2 ? [...js, -1] : js.slice(),
      n = v.length,
      R = [];
    for (let r = 0; r < n - 1; r++) {
      const x = [];
      for (let i = 0; i < n / 2; i++) {
        const a = v[i],
          b = v[n - 1 - i];
        if (a >= 0 && b >= 0) x.push(r % 2 ? [b, a] : [a, b]);
      }
      R.push(x);
      v.splice(1, 0, v.pop());
    }
    return R;
  }
  function liga(n, ops) {
    const R = rodizio(embaralha(faixa(n))),
      T = ops.turnos === 2 ? [...R, ...R.map(r => r.map(([a, b]) => [b, a]))] : R;
    return T.flatMap((r, i) =>
      r.map(([a, b], j) =>
        mk({
          id: `S${i + 1}-${j}`,
          a,
          b,
          chave: "S",
          fase: "S" + (i + 1),
          r: i + 1,
          bo: ops.bo,
          ...nome("rodada", i + 1, T.length),
        }),
      ),
    );
  }
  // Tabela dos pontos corridos: pontos, saldo de jogos, confronto direto e, por fim, partida extra (T.ordem).
  function tabLiga(T) {
    const ms = T.ms.filter(m => m.chave === "S" && m.w),
      L = faixa(T.n).map(p => ({ p, v: 0, d: 0, sg: 0 }));
    for (const m of ms) {
      const g = L[jog(m, "w")],
        d = L[jog(m, "l")],
        s = m.games.reduce((x, k) => x + (k.w === m.w ? 1 : -1), 0);
      g.v++;
      d.d++;
      g.sg += s;
      d.sg -= s;
    }
    // separa um bloco pelo critério; quem continuar igual vai para o confronto direto só entre eles
    const separa = (bloco, nota) => {
      const notas = [...new Set(bloco.map(nota))].sort((a, b) => b - a);
      return notas.map(k => bloco.filter(x => nota(x) === k));
    };
    const direto = bloco => {
      if (bloco.length < 2) return [bloco];
      const ps = bloco.map(x => x.p),
        entre = ms.filter(m => ps.includes(m.a) && ps.includes(m.b));
      const partes = separa(bloco, x =>
        entre.reduce((s, m) => s + (jog(m, "w") === x.p) - (jog(m, "l") === x.p), 0),
      );
      return partes.length === 1 ? partes : partes.flatMap(direto);
    };
    const blocos = separa(L, x => x.v)
      .flatMap(b => separa(b, x => x.sg))
      .flatMap(direto);
    const extra = p => (T.ordem?.includes(p) ? T.ordem.indexOf(p) : 99);
    // fa igual = empate de verdade, que só a partida extra resolve
    return blocos.flatMap((b, i) =>
      b.map(x => ({ ...x, pts: 3 * x.v, fa: -i })).sort((x, y) => extra(x.p) - extra(y.p)),
    );
  }
  const tabela = T => (T.tipo === "liga" ? tabLiga(T) : tabSuico(T));
  function copa(n, ops) {
    const g = numGrupos(n),
      o = embaralha(faixa(n)),
      grupos = faixa(g).map(() => []);
    o.forEach((p, i) => grupos[i % g].push(p));
    const rr = grupos.map(rodizio),
      ms = [];
    for (let r = 0; r < 3; r++)
      rr.forEach((x, gi) =>
        (x[r] || []).forEach(([a, b], i) =>
          ms.push(
            mk({
              id: `G${gi}-${r}-${i}`,
              a,
              b,
              chave: "G",
              g: gi,
              fase: "G" + (r + 1),
              r: r + 1,
              bo: ops.bo,
              ...nome("grupoRodada", "ABCDEFGHIJKL"[gi], r + 1),
            }),
          ),
        ),
      );
    return { grupos, ms };
  }
  const feitas = (T, f) => T.ms.filter(m => m.w && m.a >= 0 && m.b >= 0 && f(m));
  function tabGrupo(T, gi) {
    // vitorias, depois confronto direto entre os empatados, depois partidas extras
    const js = T.grupos[gi],
      ms = feitas(T, m => m.chave === "G" && m.g === gi),
      v = (p, c) => ms.filter(m => jog(m, "w") === p && (!c || c.includes(jog(m, "l")))).length;
    const L = js.map(p => ({ p, v: v(p), d: ms.filter(m => jog(m, "l") === p).length }));
    L.forEach(x => {
      x.cd = v(
        x.p,
        L.filter(y => y.v === x.v).map(y => y.p),
      );
      x.ex = T.extra?.[gi]?.ordem ? T.extra[gi].ordem.length - T.extra[gi].ordem.indexOf(x.p) : 0;
      if (T.extra?.[gi]?.ordem && !T.extra[gi].ordem.includes(x.p)) x.ex = 0;
    });
    return L.sort((x, y) => y.v - x.v || x.d - y.d || y.cd - x.cd || y.ex - x.ex);
  }
  function fechaGrupos(T) {
    const X = T.ms.filter(m => m.chave === "X");
    let falta = false;
    T.extra = T.extra || {};
    T.grupos.forEach((js, gi) => {
      const t = tabGrupo(T, gi),
        e = T.extra[gi];
      if (e) {
        if (e.ordem) return;
        const [m1, m2] = e.ms.map(i => get(T, i));
        if (m1.w && m2.w) {
          e.ordem =
            e.vagas === 2
              ? [jog(m1, "w"), jog(m2, "w"), jog(m2, "l")]
              : [jog(m2, "w"), jog(m2, "l"), jog(m1, "l")];
        } else falta = true;
        return;
      }
      const emp = t.filter(x => x.v === t[1].v && x.cd === t[1].cd);
      if (emp.length < 3) return; // com 2, o confronto direto já resolveu
      const vagas = 2 - t.indexOf(emp[0]),
        [a, b, c] = embaralha(emp.map(x => x.p)),
        L = "ABCDEFGHIJKL"[gi],
        id = `X${gi}`;
      T.ms.push(
        mk({
          id: id + "-0",
          a,
          b,
          bo: T.ops.bo,
          chave: "X",
          g: gi,
          fase: "X1",
          r: 4,
          ...nome("desempateGrupo", L),
        }),
        mk({
          id: id + "-1",
          pa: [id + "-0", vagas === 2 ? "l" : "w"],
          b: c,
          bo: T.ops.bo,
          chave: "X",
          g: gi,
          fase: "X2",
          r: 5,
          ...nome("desempateGrupo", L),
        }),
      );
      T.extra[gi] = { vagas, ms: [id + "-0", id + "-1"], ordem: null };
      falta = true;
    });
    if (falta) return;
    const tab = T.grupos.map((_, i) => tabGrupo(T, i)),
      g = tab.length;
    let pares;
    if (pot(g) === g) {
      const L = [],
        Rr = [];
      for (let i = 0; i < g; i += 2) {
        L.push([tab[i][0].p, tab[i + 1][1].p]);
        Rr.push([tab[i + 1][0].p, tab[i][1].p]);
      }
      pares = [...L, ...Rr];
    } else {
      // numero quebrado de grupos: os melhores primeiros folgam
      const ap = x => x.v / (x.v + x.d),
        pri = tab.map((t, i) => ({ ...t[0], g: i })).sort((a, b) => ap(b) - ap(a)),
        seg = tab.map((t, i) => ({ ...t[1], g: i })).sort((a, b) => ap(b) - ap(a));
      const s = [...pri, ...seg],
        P = pot(s.length);
      let o = [0];
      while (o.length < P) o = o.flatMap(x => [x, 2 * o.length - 1 - x]);
      const sl = o.map(i => s[i] || null),
        par = faixa(P / 2).map(i => [sl[2 * i], sl[2 * i + 1]]),
        bate = ([a, b]) => a && b && a.g === b.g;
      for (const x of par)
        if (bate(x)) {
          const y = par.find(y => y !== x && y[1] && !bate([x[0], y[1]]) && !bate([y[0], x[1]]));
          if (y) [x[1], y[1]] = [y[1], x[1]];
        }
      pares = par.map(([a, b]) => (a ? [a.p, b ? b.p : -1] : [b.p, -1]));
    }
    T.ms.push(...chave(pares, "K", "W", T.ops, true).flat());
    T.mata = true;
  }
  /* ---------- suico ---------- */
  function tabSuico(T) {
    const L = faixa(T.n).map(p => ({ p, v: 0, d: 0, f: 0, adv: [] }));
    T.ms.forEach(m => {
      if (m.chave !== "S" || !m.w) return;
      const g = jog(m, "w"),
        d = jog(m, "l");
      L[g].v++;
      if (d < 0) {
        L[g].f++;
        return;
      }
      L[d].d++;
      L[g].adv.push(d);
      L[d].adv.push(g);
    });
    L.forEach(x => {
      const soma = x.adv.reduce((s, p) => s + L[p].v, 0);
      x.fa = soma + (x.adv.length ? Math.floor((x.f * soma) / x.adv.length) : 0); // folga = um adversário médio
    });
    const o = T.ordem || [],
      ps = p => (o.includes(p) ? o.indexOf(p) : 99);
    return L.sort((x, y) => y.v - x.v || y.fa - x.fa || ps(x.p) - ps(y.p));
  }
  function rodadaSuica(T) {
    const r = (T.rod = (T.rod || 0) + 1),
      t = tabSuico(T);
    let fila =
      r === 1
        ? embaralha(t)
        : t
            .map(x => [x, Math.random()])
            .sort((a, b) => b[0].v - a[0].v || b[0].fa - a[0].fa || a[1] - b[1])
            .map(x => x[0]);
    let folga = null;
    if (fila.length % 2) {
      const m = Math.min(...fila.map(x => x.f));
      folga = fila.findLast(x => x.f === m);
      fila = fila.filter(x => x !== folga);
    }
    let passos;
    const casa = (q, rep) => {
      // o de cima pega o mais próximo que ainda não enfrentou; volta atrás se travar
      if (!q.length) return [];
      if (++passos > 30000) return null;
      const [x, ...z] = q;
      for (const y of z) {
        const ja = x.adv.includes(y.p);
        if (ja && !rep) continue;
        const s = casa(
          z.filter(k => k !== y),
          rep - (ja ? 1 : 0),
        );
        if (s) return [[x.p, y.p], ...s];
      }
      return null;
    };
    let pares = null;
    for (let rep = 0; !pares && rep <= fila.length; rep++) {
      passos = 0;
      pares = casa(fila, rep);
    }
    pares = pares || faixa(fila.length / 2).map(i => [fila[2 * i].p, fila[2 * i + 1].p]);
    if (folga) pares.push([folga.p, -1]);
    T.ms.push(
      ...pares.map(([a, b], i) =>
        mk({
          id: `S${r}-${i}`,
          a,
          b,
          bo: T.ops.bo,
          chave: "S",
          fase: "S" + r,
          r,
          ...nome("rodada", r, T.ops.rodadas),
        }),
      ),
    );
  }
  const rodadasPadrao = n => Math.max(3, Math.ceil(Math.log2(n)));
  // Limite de rodadas do suíço em que ninguém repete adversário (medido em simulação).
  const rodadasMax = n => ({ 4: 3, 5: 3, 6: 3, 7: 5, 8: 5, 9: 6, 10: 7 })[n] || (n < 4 ? 1 : 9);

  /* ---------- andamento ---------- */
  function anda(T) {
    for (let mudou = true; mudou; ) {
      mudou = false;
      for (const m of T.ms) {
        if (m.w) continue;
        for (const s of ["a", "b"]) {
          const o = m["p" + s];
          if (m[s] == null && o) {
            const x = get(T, o[0]);
            if (x.w) {
              m[s] = jog(x, o[1]);
              mudou = true;
            }
          }
        }
        if (m.a != null && m.b != null && (m.a < 0 || m.b < 0)) {
          m.w = m.a < 0 && m.b >= 0 ? "b" : "a";
          mudou = true;
        }
      }
      if (mudou || T.ms.some(m => !m.w)) continue;
      // tudo que existe foi jogado: proxima etapa ou campeao
      if (T.tipo === "elim" || T.mata) T.camp = jog(T.ms.at(-1), "w");
      else if (T.tipo === "dupla") {
        const f = get(T, "F1"),
          f2 = get(T, "F2");
        if (f2) T.camp = jog(f2, "w");
        else if (f.w === "a") T.camp = f.a;
        else {
          T.ms.push(
            mk({
              id: "F2",
              chave: "F",
              fase: "F2",
              r: 2,
              ...nome("finalDecisiva"),
              a: f.a,
              b: f.b,
              bo: f.bo,
            }),
          );
        }
      } else if (T.tipo === "copa") {
        fechaGrupos(T);
        mudou = true;
      } else if (T.ordem || T.ms.some(m => m.chave === "X")) {
        const u = T.ms.at(-1);
        T.camp = jog(u, "w");
        T.ordem = [T.camp, jog(u, "l")];
      } else if (T.tipo === "suico" && (T.rod || 0) < T.ops.rodadas) {
        rodadaSuica(T);
        mudou = true;
      } else {
        const t = tabela(T),
          e = t.filter(x => x.v === t[0].v && x.fa === t[0].fa);
        if (e.length === 1) T.camp = t[0].p;
        else {
          const R = chave(sorteio(e.map(x => x.p)), "X", "X", T.ops, false);
          R.flat().forEach(m =>
            Object.assign(m, e.length === 2 ? nome("desempateTitulo") : nome("desempate", m.tx)),
          );
          T.ms.push(...R.flat());
          mudou = true;
        }
      }
    }
  }
  function cria(tipo, n, ops = {}) {
    if (!TIPOS[tipo] || n < TIPOS[tipo].min) throw Error("jogadores insuficientes");
    const T = {
      tipo,
      n,
      ops: {
        bo: [1, 3].includes(ops.bo) ? ops.bo : 1,
        boFinal: [1, 3, 5].includes(ops.boFinal) ? ops.boFinal : 1,
        turnos: ops.turnos === 2 ? 2 : 1,
        rodadas: Math.max(1, Math.min(rodadasMax(n), ops.rodadas || rodadasPadrao(n))),
      },
      ms: [],
      camp: null,
    };
    if (tipo === "elim") T.ms = chave(sorteio(faixa(n)), "W", "W", T.ops, true).flat();
    if (tipo === "dupla") T.ms = dupla(n, T.ops);
    if (tipo === "copa") Object.assign(T, copa(n, T.ops));
    if (tipo === "liga") T.ms = liga(n, T.ops);
    anda(T);
    return T;
  }
  const pronta = m => !!m && !m.w && m.a >= 0 && m.b >= 0 && m.a != null && m.b != null;
  const prox = (T, foco) => {
    const f = foco && get(T, foco);
    return pronta(f) ? f : T.ms.find(pronta) || null;
  };
  function resultado(T, id, lado) {
    const m = get(T, id);
    m.w = lado;
    anda(T);
  }
  function conta(tipo, n, ops = {}) {
    // partidas de verdade [min,max], sem folgas
    if (tipo === "elim") return [n - 1, n - 1];
    if (tipo === "dupla") return [2 * n - 2, 2 * n - 1];
    if (tipo === "suico") {
      const r = Math.min(rodadasMax(n), ops.rodadas || rodadasPadrao(n));
      return [r * (n >> 1), r * (n >> 1)];
    }
    if (tipo === "liga") {
      const k = ((n * (n - 1)) / 2) * (ops.turnos === 2 ? 2 : 1);
      return [k, k];
    }
    const g = numGrupos(n),
      t = faixa(g).map(i => Math.floor(n / g) + (i < n % g ? 1 : 0));
    const x = t.reduce((s, k) => s + (k * (k - 1)) / 2, 0) + 2 * g - 1;
    return [x, x];
  }
  function vice(T) {
    if (T.camp == null) return null;
    if (T.tipo === "suico" || T.tipo === "liga") return tabela(T).find(x => x.p !== T.camp).p;
    return jog(T.ms.at(-1), "l");
  }
  // torneios salvos pela versão anterior (S.rounds)
  function antigo(rounds, n, finalBo3) {
    const T = { tipo: "elim", n, ops: { bo: 1, boFinal: finalBo3 ? 3 : 1 }, ms: [], camp: null };
    rounds.forEach((r, ri) =>
      r.forEach((m, i) =>
        T.ms.push({
          ...m,
          id: `W${ri + 1}-${i}`,
          chave: "W",
          fase: "W" + (ri + 1),
          r: ri + 1,
          ...nomeFase(rounds.length - ri, ri + 1),
          ...(ri ? { pa: [`W${ri}-${2 * i}`, "w"], pb: [`W${ri}-${2 * i + 1}`, "w"] } : {}),
        }),
      ),
    );
    anda(T);
    return T;
  }
  return {
    TIPOS,
    cria,
    prox,
    pronta,
    resultado,
    conta,
    vice,
    renomeia,
    antigo,
    get,
    tabela,
    tabSuico,
    tabGrupo,
    numGrupos,
    embaralha,
    rodadasPadrao,
    rodadasMax,
  };
})();
if (typeof module !== "undefined") module.exports = F;
