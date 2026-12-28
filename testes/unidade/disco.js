// O torneio nunca se perde: arquivo estragado, cópia, disco que recusa.
const fs = require("fs"),
  { ok, fim, pasta } = require("../apoio/conta.js"),
  { le, grava, recupera } = require("../../src/principal/disco.js");
const d = pasta(),
  f = d + "/torneio.json",
  j = JSON.stringify;
ok(recupera(f).situacao === "novo", "nunca existiu");
grava(f, j({ v: 1 }), true);
grava(f, j({ v: 2 }), true);
ok(le(f).v === 2 && le(f + ".bak").v === 1, "guarda a versão anterior");
ok(!fs.existsSync(f + ".tmp"), "não deixa sobra");
fs.mkdirSync(f + ".tmp");
let erro = 0;
try {
  grava(f, j({ v: 3 }), true);
} catch {
  erro = 1;
}
ok(erro && le(f).v === 2 && le(f + ".bak").v === 1, "falhou: avisa e não mexe em nada");
fs.rmdirSync(f + ".tmp");
fs.writeFileSync(f, '{"v":2,"meta');
let r = recupera(f);
ok(r.situacao === "copia" && r.dados.v === 1, "estragado: abre a cópia");
ok(
  fs.readdirSync(d).some(x => /estragado/.test(x)),
  "guarda o estragado",
);
grava(f, j({ v: 4 }), true);
ok(le(f + ".bak").v === 1, "o estragado não vira cópia");
fs.renameSync(f, f + ".tmp");
ok(recupera(f).dados.v === 4, "desligou no meio da troca");
fs.rmSync(f + ".tmp");
fs.writeFileSync(f, "x");
fs.writeFileSync(f + ".bak", "y");
r = recupera(f);
ok(r.situacao === "perdido" && r.dados === null, "tudo estragado: diz que perdeu");
fs.rmSync(d, { recursive: true });
fim();
