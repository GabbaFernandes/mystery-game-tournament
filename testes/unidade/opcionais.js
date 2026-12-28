// Todo arquivo de opcionais/ importa inteiro: nada cortado, recusado ou repetido.
const fs = require("fs"),
  path = require("path"),
  { ok, fim } = require("../apoio/conta.js"),
  { confere } = require("../../src/principal/pacotes.js"),
  d = path.join(__dirname, "../../opcionais");
const ids = new Set();
for (const f of fs.readdirSync(d).filter(f => f.endsWith(".json"))) {
  const cru = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")),
    p = confere(cru);
  ok(p && p.jogos.length === cru.jogos.length, f + ": todos os jogos entram");
  ok(p?.id && !ids.has(p.id), f + ": id próprio");
  ids.add(p?.id);
  cru.jogos.forEach((j, i) =>
    ok(
      require("util").isDeepStrictEqual({ ...j }, { ...p?.jogos[i] }),
      f + ": " + (j.jogo || j.nome) + " mudou ao importar",
    ),
  );
  const ch = cru.jogos.flatMap(j => (j.chaves || []).map(c => c + (j.modo ? "~" + j.modo : "")));
  ok(new Set(ch).size === ch.length, f + ": chave repetida " + ch.filter((c, i) => ch.indexOf(c) !== i));
}
fim();
