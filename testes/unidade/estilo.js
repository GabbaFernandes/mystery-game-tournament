// A cara do app mora no primeiro bloco do style.css. Este teste acusa cor, letra ou tempo escrito fora dele, nome que não
// existe (o navegador ignora em silêncio) e nome que ninguém usa.
const fs = require("fs"),
  path = require("path"),
  { ok, fim } = require("../apoio/conta.js");
const SRC = path.join(__dirname, "../../src"),
  TELA = path.join(SRC, "tela");
const le = f => fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, x => x.replace(/[^\n]/g, ""));
const css = le(path.join(TELA, "style.css")),
  corte = css.indexOf("\n}"),
  inicio = css.slice(0, corte),
  resto = css.slice(corte);
const nomes = new Map([...inicio.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2]]));
ok(/^\s*:root \{/.test(inicio) && nomes.size > 50, "o style.css começa pelo bloco :root");

const linha0 = inicio.split("\n").length - 1;
resto.split("\n").forEach((l, i) => {
  const onde = `style.css:${linha0 + i + 1}: ${l.trim()}`;
  if (!/^\s+[\w-]+:|^\s{4,}/.test(l)) return; // seletor: #side não é cor
  ok(!/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(/i.test(l), "cor fora do começo, " + onde);
  ok(!/font-size:(?!\s*var\()|font-family:(?!\s*(?:var\(|inherit))/.test(l), "letra fora do começo, " + onde);
  ok(!/(?<![\w-])[\d.]+m?s\b/.test(l), "tempo fora do começo, " + onde);
});

const usados = new Set([...css.matchAll(/var\(--([\w-]+)/g)].map(m => m[1]));
for (const f of fs.readdirSync(TELA).filter(f => f.endsWith(".js"))) {
  const s = le(path.join(TELA, f));
  for (const [, n] of s.matchAll(/var\(--([\w-]+)|/g)) if (n) usados.add(n);
  for (const [, n] of s.matchAll(/estilo\("([\w-]+)"\)/g)) usados.add(n);
  for (const [, l] of s.matchAll(/\[([^\]]*)\]\.map\(estilo\)/g))
    for (const [, n] of l.matchAll(/"([\w-]+)"/g)) usados.add(n);
  ok(
    !/cssText|style="[^"$]*(?:#[0-9a-f]{3,8}\b|font-size|margin|padding)/i.test(s),
    `${f}: estilo escrito no código`,
  );
}
usados.delete("h"); // o quanto o botão "segure" já encheu: controle.js
for (const n of usados) ok(nomes.has(n), `não existe --${n}`);
for (const n of nomes.keys()) ok(usados.has(n), `ninguém usa --${n}`);

// a janela nasce nesta cor, antes de a tela carregar
const janela = /backgroundColor: "([^"]+)"/.exec(le(path.join(SRC, "principal/main.js")))[1];
ok(janela === nomes.get("fundo"), `main.js abre em ${janela}, e o fundo é ${nomes.get("fundo")}`);
fim();
