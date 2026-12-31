// Os textos do app moram em src/textos/. Este teste acusa texto que voltou para o código, nome de texto que não existe
// (só apareceria como "undefined" na tela), texto que ninguém usa, e idioma com chave faltando ou sobrando.
const fs = require("fs"),
  path = require("path"),
  { ok, fim } = require("../apoio/conta.js");
const SRC = path.join(__dirname, "../../src"),
  TEXTOS = path.join(SRC, "textos");
const TX = require(path.join(TEXTOS, "pt-BR.js"));
const acha = (o, caminho) => caminho.reduce((x, k) => x?.[k], o);
const ehGrupo = v => v && typeof v === "object" && !Array.isArray(v);
const usados = new Set();

// Tira comentários. "//" só conta no começo ou depois de espaço, para não cortar endereços da internet.
const semComentario = s =>
  s.replace(/\/\*[\s\S]*?\*\//g, x => x.replace(/[^\n]/g, "")).replace(/(^|\s)\/\/.*$/gm, "$1");
// Registros técnicos ficam no código: ajudam quem corrige defeitos, e ninguém os lê na tela.
const TECNICO = /anota\(|console\.error|Error\(|\? "pasta do código"/;

for (const pasta of ["tela", "principal"])
  for (const f of fs.readdirSync(path.join(SRC, pasta)).filter(f => /\.(js|html)$/.test(f))) {
    let apelidos = { TX: [] }; // "X = TX.jogos" vale até o próximo X
    semComentario(fs.readFileSync(path.join(SRC, pasta, f), "utf8"))
      .split("\n")
      .forEach((l, i) => {
        const onde = `${pasta}/${f}:${i + 1}`;
        const importa = /const (TX|\{ (\w+): (\w+) \}) = require\("\.\.\/textos/.exec(l);
        if (importa?.[2]) apelidos[importa[3]] = [importa[2]];
        for (const [, nome, de, resto] of l.matchAll(/\b([A-Z]) = (TX|X)((?:\.\w+)*)\s*[,;]/g))
          apelidos[nome] = [...apelidos[de], ...resto.split(".").filter(Boolean)];
        if (/const X = typeof TX/.test(l)) apelidos.X = [];
        for (const [, de, resto] of l.matchAll(/(?<![\w$"']|(?<!\.\.)\.)([A-Z]|TX)((?:\.\w+)+)/g)) {
          if (!apelidos[de]) continue;
          let c = [...apelidos[de], ...resto.split(".").filter(Boolean)];
          // o que vem depois de um texto é método dele: TX.idioma, TX.teclado.apelidos.filter
          for (let k = 1; k < c.length; k++)
            if (acha(TX, c.slice(0, k)) !== undefined && !ehGrupo(acha(TX, c.slice(0, k)))) c = c.slice(0, k);
          ok(acha(TX, c) !== undefined, `${onde}: não existe o texto ${c.join(".")}`);
          usados.add(c.join("."));
        }
        for (const [, nome] of l.matchAll(/\bdata-tx(?:-[\w-]+)?="([\w.]+)"/g)) {
          ok(typeof acha(TX, nome.split(".")) === "string", `${onde}: não existe o texto ${nome}`);
          usados.add(nome);
        }
        if (/const \{.*\} = TX\.jogos/.test(l)) ["nota", "situacoes"].forEach(k => usados.add("jogos." + k));
        if (TECNICO.test(l)) return;
        const visivel = l.replace(/\$\{[^{}]*\}/g, "");
        ok(
          !/["'`>][^"'`]*[áéíóúãõâêôçÁÉÍÓÚÃÕÂÊÔÇ]/.test(visivel),
          `${onde}: texto fora de src/textos: ${l.trim().slice(0, 90)}`,
        );
        ok(
          !/<(?:b|h[1-3]|p|small|span|button|li|th|em)\b[^<>]*>[^<$]*\p{L}{3}/u.test(visivel) ||
            /Mystery Game<br>|kbd/.test(l),
          `${onde}: texto fora de src/textos: ${l.trim().slice(0, 90)}`,
        );
        ok(
          !/\b(?:flash|ask)\(\s*["`]/.test(l),
          `${onde}: aviso fora de src/textos: ${l.trim().slice(0, 90)}`,
        );
      });
  }

// Usar "jogos.nota" vale para tudo que está dentro dele.
const folhas = (o, c = []) =>
  Object.entries(o).flatMap(([k, v]) => (ehGrupo(v) ? folhas(v, [...c, k]) : [[[...c, k], v]]));
for (const [c] of folhas(TX))
  ok(
    c.some((_, i) => usados.has(c.slice(0, i + 1).join("."))),
    `ninguém usa o texto ${c.join(".")}`,
  );

// Todo idioma tem as mesmas chaves, do mesmo tipo.
const forma = o => folhas(o).map(([c, v]) => `${c.join(".")}: ${Array.isArray(v) ? "lista" : typeof v}`);
for (const f of fs.readdirSync(TEXTOS)) {
  const T = require(path.join(TEXTOS, f)),
    a = new Set(forma(TX)),
    b = new Set(forma(T));
  ok(T.idioma === path.parse(f).name, `${f}: o idioma lá dentro é ${T.idioma}`);
  for (const x of a) ok(b.has(x), `${f}: falta ${x}`);
  for (const x of b) ok(a.has(x), `${f}: sobra ${x}`);
}
fim();
