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
const usados = new Set(["nomeDoIdioma"]); // principal/idioma.js lê o de todos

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
        // formatos.js guarda de que texto veio o nome de cada partida: nome("rodada", 1, 3)
        if (f === "formatos.js")
          for (const [, k] of l.matchAll(/"(\w+)"/g)) if (k in TX.partidas) usados.add("partidas." + k);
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

// O que ficou igual ao português precisa estar aqui: são palavras que as duas línguas dividem. O resto, ninguém traduziu.
const IGUAIS = {
  en: "generos.puzzle formatos.dupla.nome formato.final partidas.final partidas.semi torneio.abas.final sorteio.jackpot jogos.tipos.dig diagnostico.telaTxt",
  ja: "sorteio.jackpot",
  fr: "generos.puzzle",
  es: `comum.cancelar comum.editar comum.continuar topo.formato topo.ajustes rodape.confirmar formato.final formato.botoesSim
    formato.grupos formato.minutos partidas.perdedores partidas.final partidas.semi partidas.finalDecisiva partidas.desempate torneio.abas.perdedores torneio.abas.final
    torneio.abas.grupos torneio.grupo torneio.repetir torneio.confirmar jogos.nota.portatil jogos.tipos.fis jogos.tipos.dig
    jogos.filtros.plat jogos.filtros.tipo jogos.todos jogos.listas jogos.dicaVazia jogos.usar jogos.confirmarN pacotes.importarEste
    pacotes.importado ajustes.biblioteca ajustes.idioma biblioteca.automatica primeira.conectando versao.conectando
    diagnostico.titulo diagnostico.cabecalho diagnostico.instaladoPor diagnostico.sistema diagnostico.controles diagnostico.lista
    diagnostico.biblioteca diagnostico.telaTxt`,
};
for (const [lingua, iguais] of Object.entries(IGUAIS)) {
  const T = require(path.join(TEXTOS, lingua + ".js")),
    pode = iguais.split(/\s+/);
  for (const [c, v] of folhas(TX)) {
    if (Array.isArray(v)) continue;
    // na função, só interessa o que está escrito, sem os nomes das variáveis
    const escrito = typeof v === "string" ? v : String(v).replace(/^.*?=>|\$\{[^{}]*\}/g, ""),
      nome = c.join(".");
    ok(
      String(v) !== String(acha(T, c)) ||
        !/["'`][^"'`]*\p{L}{3}/u.test(typeof v === "string" ? `"${v}"` : escrito) ||
        pode.includes(nome),
      `${lingua}.js: ${nome} está em português: ${escrito}`,
    );
  }
}

// A letra japonesa que vem no app tem o nível 1 da lista JIS: uma de fora sairia com outra cara, ou como quadradinho.
const jis = new Set(),
  euc = new TextDecoder("euc-jp");
for (let a = 0xa1; a < 0xd0; a++)
  for (let b = 0xa1; b < 0xff; b++) jis.add(euc.decode(new Uint8Array([a, b])));
for (const c of new Set(fs.readFileSync(path.join(TEXTOS, "ja.js"), "utf8")))
  if (/[\u3000-\u9fff\uff00-\uffef]/.test(c)) ok(jis.has(c) || c === "ゔ", `ja.js: "${c}" não está na fonte`);
fim();
