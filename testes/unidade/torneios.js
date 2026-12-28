// Milhares de torneios sorteados: sempre há campeão, ninguém eliminado joga e as contas da tabela fecham.
const F = require("../../src/tela/formatos.js");
const q = (c, ...a) => {
  if (!c) throw Error(a.join(" "));
};
const st = {};
let tot = 0;
for (const tipo of Object.keys(F.TIPOS))
  for (let n = F.TIPOS[tipo].min; n <= 33; n++)
    for (let k = 0; k < (n > 20 ? 20 : 100); k++) {
      let OP,
        T = F.cria(tipo, n, (OP = { bo: k % 4 < 2 ? 1 : 3, boFinal: [1, 3, 5][k % 3], turnos: 1 + (k % 2) }));
      const forte = k % 3 === 0;
      let jogos = 0,
        m;
      const der = Array(n).fill(0),
        vit = Array(n).fill(0),
        enc = new Set();
      while ((m = F.prox(T))) {
        q(++jogos < 1200, "loop", tipo, n);
        q(m.a !== m.b, "contra si", tipo, n);
        q(T.camp == null, "camp cedo");
        if (tipo === "dupla") {
          q(der[m.a] < 2 && der[m.b] < 2, "eliminado jogando", n);
        }
        if (tipo === "elim") q(!der[m.a] && !der[m.b], "eliminado");
        if (m.chave === "S" || m.chave === "G") {
          const e = [m.a, m.b].sort().join("-");
          if (enc.has(e)) {
            const s = (st.rev = st.rev || {});
            s[tipo + n] = (s[tipo + n] || 0) + 1;
            q(m.chave === "S", "repetiu grupo");
          }
          enc.add(e);
        }
        const w = forte ? (m.a < m.b ? "a" : "b") : Math.random() < 0.5 ? "a" : "b";
        vit[m[w]]++;
        der[m[w === "a" ? "b" : "a"]]++;
        {
          const nd = (m.bo - 1) / 2,
            pd = (Math.random() * (nd + 1)) | 0;
          for (let z = 0; z < pd; z++) m.games.push({ w: w === "a" ? "b" : "a" });
          for (let z = 0; z <= nd; z++) m.games.push({ w });
        }
        {
          const fi =
            (tipo === "elim" && m.id === T.ms.at(-1).id) ||
            m.chave === "F" ||
            (tipo === "copa" && T.mata && m.id === T.ms.at(-1).id);
          q(m.bo === (fi ? OP.boFinal : OP.bo), "bo", tipo, n, m.id, m.bo);
        }
        F.resultado(T, m.id, w);
        if (k % 10 === 0) T = JSON.parse(JSON.stringify(T));
      }
      q(T.camp != null, "sem campeao", tipo, n, JSON.stringify(T.ms.filter(x => !x.w)));
      q(
        T.ms.every(x => x.w),
        "sobrou",
        tipo,
        n,
      );
      const v = F.vice(T);
      q(v >= 0 && v !== T.camp, "vice", tipo, n, v);
      if (tipo === "suico") {
        const t = F.tabSuico(T);
        q(t.find(x => x.p === T.camp).v === Math.max(...t.map(x => x.v)), "campeao sem mais vitorias");
      } else if (forte) q(T.camp === 0, "o melhor nao ganhou", tipo, n, T.camp);
      const [lo, hi] = F.conta(tipo, n, OP),
        ex = T.ms.filter(x => x.chave === "X" && x.a >= 0 && x.b >= 0).length;
      q(jogos - ex >= lo && jogos - ex <= hi, "conta", tipo, n, jogos, ex, lo, hi);
      if (tipo === "dupla") {
        q(
          der.every((d, p) => (p === T.camp ? d < 2 : d === 2)),
          "derrotas",
          n,
          der,
        );
      }
      if (tipo === "elim")
        q(
          der.every((d, p) => d === (p === T.camp ? 0 : 1)),
          "derrotas elim",
        );
      if (tipo === "suico") {
        const t = F.tabSuico(T);
        q(
          t.every(x => x.v + x.d === T.ops.rodadas),
          "rodadas",
        );
        q(Math.max(...t.map(x => x.f)) <= 1, "folga dupla", n);
        q(t[0].p === T.camp, "tabela topo", n);
      }
      if (tipo === "liga") {
        const t = F.tabela(T);
        q(t[0].p === T.camp, "liga topo");
        q(
          t.every(x => x.v + x.d === (n - 1) * OP.turnos),
          "liga jogos",
        );
        q(t.reduce((s, x) => s + x.sg, 0) === 0, "saldo");
        q(t.find(x => x.p === T.camp).pts === Math.max(...t.map(x => x.pts)), "pts");
        const S = T.ms.filter(x => x.chave === "S");
        for (const f of new Set(S.map(x => x.fase))) {
          const u = S.filter(x => x.fase === f).flatMap(x => [x.a, x.b]);
          q(new Set(u).size === u.length, "2x na rodada");
        }
      }
      if (tipo === "copa") {
        q(
          T.grupos.every(g => g.length > 2 && g.length < 5),
          "tamanho",
        );
        const K1 = T.ms.filter(x => x.fase === "K1");
        const gr = p => T.grupos.findIndex(g => g.includes(p));
        q(
          K1.every(x => x.a < 0 || x.b < 0 || gr(x.a) !== gr(x.b)),
          "mesmo grupo",
          n,
        );
        q(!K1.some(x => x.a < 0 && x.b < 0), "folga dupla");
        const cl = new Set(K1.flatMap(x => [x.a, x.b]).filter(x => x >= 0));
        q(cl.size === 2 * T.grupos.length, "classificados");
        T.grupos.forEach((_, i) =>
          F.tabGrupo(T, i)
            .slice(0, 2)
            .forEach(x => q(cl.has(x.p), "classificou errado", n)),
        );
      }
      const s = (st[tipo] = st[tipo] || { t: 0, extra: 0 });
      s.t++;
      if (ex) s.extra++;
      tot++;
    }
console.log(`${tot} passaram, 0 falharam`);
