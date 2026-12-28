// Resumo da base pública e decisão de versus, sem usar a internet.
const fs = require("fs"),
  { ok, fim, pasta } = require("../apoio/conta.js"),
  { baseZip, zip } = require("../apoio/biblioteca.js"),
  I = require("../../src/principal/internet.js");
(async () => {
  const d = pasta();
  fs.writeFileSync(d + "/b.zip", baseZip());
  const b = await I.indice(d + "/b.zip"),
    q = (sis, nome, rom = "") => I.decide(b, null, { sis, nome, rom })?.local;
  ok(q("ps2", "Punho Lendário 7") === "versus", "luta é versus");
  ok(q("ps2", "PUNHO LENDARIO 7 (USA) [!]") === "versus", "nome com região e sem acento");
  ok(q("ps2", "Punho Solitário") === "solo", "um jogador");
  ok(q("snes", "Dupla Imbatível") === "coop", "só coop");
  ok(q("nes", "Será que Tem 1") === "duvida", "em dúvida");
  ok(q("arcade", "x", "luta1") === "versus", "arcade pela ROM");
  ok(q("snes", "Nunca Existiu") === undefined, "desconhecido");
  const p = I.decide(b, null, { sis: "ps2", nome: "Punho Lendário 7 Edição Turbo", rom: "" });
  ok(p.local === "duvida" && /parecido/.test(p.motivo), "nome parecido vira dúvida");
  ok(I.genero(b, { sis: "ps2", nome: "Punho Lendário 7" }) === "luta", "gênero");
  ok(I.dados(b, { sis: "n64", nome: "Kart dos Bichos" }).tela2, "tela dividida");
  ok(I.decide(null, null, { sis: "ps2", nome: "x" }) === null, "sem base");
  fs.writeFileSync(d + "/r.zip", zip({ "Metadata.xml": "<a/>", "Mame.xml": "<a/>" }));
  ok(
    await I.indice(d + "/r.zip").then(
      () => 0,
      e => /formato/.test(e.message),
    ),
    "base que mudou de formato é recusada",
  );
  fs.writeFileSync(d + "/c.zip", baseZip().subarray(0, 5000));
  ok(
    await I.indice(d + "/c.zip").then(
      () => 0,
      () => 1,
    ),
    "download cortado é recusado",
  );
  fs.rmSync(d, { recursive: true });
  fim();
})();
