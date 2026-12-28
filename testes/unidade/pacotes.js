// Arquivos de regras vindos de outra pessoa: só passa o que é conhecido, no tamanho certo.
const fs = require("fs"),
  { ok, fim, pasta } = require("../apoio/conta.js"),
  P = require("../../src/principal/pacotes.js"),
  d = pasta(),
  c = j => P.confere({ formato: "mgt-regras", nome: "N", jogos: [j] })?.jogos[0];
ok(
  P.confere(null) === null &&
    P.confere([]) === null &&
    P.confere({ formato: "mgt-regras", jogos: 3 }) === null,
  "o que não é pacote",
);
const j = c({
  chaves: ["snes:abc"],
  nome: "x".repeat(99),
  regras: ["a\nb", 5, "y".repeat(500), "", "c", "d"],
  genero: "__proto__",
  steam: "1",
  id: "z",
  ctl: {},
});
ok(
  j.nome.length === 50 &&
    j.regras[0] === "a b" &&
    j.regras[1].length === 140 &&
    !j.genero &&
    !("steam" in j) &&
    !("id" in j) &&
    !("ctl" in j),
  "limpa os campos " + JSON.stringify(Object.keys(j)),
);
ok(
  c({ chaves: ["sega-cd:mario"] }) && c({ chaves: ["pc:東方"] }) && c({ chaves: ["arcade:#rom"] }),
  "chaves válidas",
);
ok(!c({ chaves: ['a"<b>:x'] }) && !c({ chaves: [] }) && !c({ nome: "sem chave" }), "chaves inválidas");
const f = c({ fisico: true, nome: "Dama", emoji: "<b>", cor: "red" });
ok(f.emoji === "🎲" && f.cor === "#6c5ce7", "ícone e cor inválidos viram o padrão");
ok(c({ fisico: true, nome: "Dama", emoji: "🎯", cor: "#aa3300" }).emoji === "🎯", "ícone bom fica");
const meu = {
    id: "abcd1234-ef",
    nome: "Ação já",
    jogos: [{ chaves: ["snes:a"], jogo: "Jogo A", regras: ["r"] }, { chaves: ["ruim"] }],
  },
  a = P.exporta(d, meu),
  b = P.exporta(d, meu);
ok(/regras-acao-ja\.json$/.test(a.arquivo) && a.fora === 1, "exporta e conta o que ficou fora");
ok(b.arquivo !== a.arquivo, "não passa por cima");
ok(P.exporta(d + "/nao-existe", meu).arquivo === null, "pasta ruim não quebra");
fs.writeFileSync(d + "/lixo.json", "{");
fs.mkdirSync(d + "/pasta.json");
const l = P.procura([d, "/nao/existe"]);
ok(
  l.length === 2 && l[0].id === meu.id && l[0].jogos[0].jogo === "Jogo A",
  "acha só os válidos, com o id de quem fez",
);
fs.rmSync(d, { recursive: true });
fim();
