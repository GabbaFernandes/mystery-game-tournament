// Leitura da Steam: jogos certos, e um registro estranho nunca derruba a biblioteca.
const fs = require("fs"),
  path = require("path"),
  os = require("os"),
  { ok, fim, pasta } = require("../apoio/conta.js"),
  { monta, versus, fisicos, jogos } = require("../apoio/biblioteca.js");
console.error = () => {};
const h = pasta();
process.env.HOME = process.env.USERPROFILE = h;
// no Windows a pasta vem do registro; aqui ela é apontada à mão, como em Ajustes
const EXTRA = process.platform === "win32" ? [h + "/.local/share/Steam"] : [];
const steam = require("../../src/principal/steam.js"),
  { vdf, bin } = require("../../src/principal/vdf.js");
monta(h, h + "/dados");
const le = f => JSON.parse(fs.readFileSync(h + "/dados/" + f)),
  base = le("info/base.json"),
  pacote = le("pacote.json"),
  st = h + "/.local/share/Steam",
  cfg = st + "/userdata/1/config";
let r = steam.scan(EXTRA, { base, pacote });
ok(os.homedir() === h, "usa a pasta de mentira");
ok(r.roleta.length === versus + fisicos, "com versus: " + r.roleta.length);
ok(r.ids.length === jogos.length + 1, "atalhos e loja, sem o que ainda baixa");
ok(r.outros.find(g => g.nome === "Punho Solitário")?.local === "solo", "um jogador");
ok(
  r.roleta.find(g => g.id === "luta1").botoes && r.roleta.find(g => g.id === "luta1").ficha,
  "arcade com botões e ficha",
);
ok(new Set(r.roleta.map(g => g.id)).size === r.roleta.length, "ids únicos");
ok(
  steam.scan(EXTRA, {}).roleta.length === 0 && steam.scan(EXTRA, {}).ids.length === r.ids.length,
  "sem base: lê tudo, não afirma nada",
);
const antes = JSON.stringify(
  fs.readdirSync(st, { recursive: true }).map(f => [f, fs.statSync(path.join(st, f)).mtimeMs]),
);
steam.scan(EXTRA, { base, pacote });
ok(
  JSON.stringify(
    fs.readdirSync(st, { recursive: true }).map(f => [f, fs.statSync(path.join(st, f)).mtimeMs]),
  ) === antes,
  "não escreve na Steam",
);
// registros estranhos
const z = s => Buffer.concat([Buffer.from(s), Buffer.from([0])]),
  bom = fs.readFileSync(cfg + "/shortcuts.vdf");
const item = (k, ...p) => Buffer.concat([Buffer.from([0]), z(k), ...p, Buffer.from([8])]),
  t = (k, v) => Buffer.concat([Buffer.from([1]), z(k), z(v)]),
  n = (k, v) => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(v);
    return Buffer.concat([Buffer.from([2]), z(k), b]);
  };
const ruins = [
  item("a", n("AppName", 7), t("Exe", "x")),
  item("b", t("AppName", "Texto no id"), t("appid", "abc")),
  item("c", n("Exe", 3), t("AppName", "Exe número")),
  t("solto", "não é um atalho"),
];
fs.writeFileSync(
  cfg + "/shortcuts.vdf",
  Buffer.concat([bom.subarray(0, bom.length - 2), ...ruins, Buffer.from([8, 8])]),
);
fs.mkdirSync(st + "/config", { recursive: true });
fs.writeFileSync(st + "/config/loginusers.vdf", '"users" { "lixo" { "mostrecent" "1" } }');
fs.writeFileSync(
  st + "/steamapps/libraryfolders.vdf",
  '"libraryfolders" { "0" { "path" { "a" "b" } } "1" "x" }',
);
fs.writeFileSync(st + "/steamapps/appmanifest_9.acf", '"AppState" { "name" { } "StateFlags" "4"');
r = steam.scan(EXTRA, {
  base,
  pacote: { jogos: [null, 5, {}, { id: 3 }, { id: "x" }, ...pacote.jogos], correcoes: "não é lista" },
});
ok(r.roleta.length === versus + fisicos, "registros estranhos são pulados: " + r.roleta.length);
ok(steam.scan(EXTRA, { pacote: { jogos: 3 } }).ids.length > 0, "pacote inválido é ignorado");
for (let i = 0; i < 300; i++) {
  const b = Buffer.from(bom);
  for (let k = 0; k < 6; k++) b[(Math.random() * b.length) | 0] = Math.random() * 256;
  fs.writeFileSync(cfg + "/shortcuts.vdf", b.subarray(0, i % 2 ? b.length : (Math.random() * b.length) | 0));
  try {
    steam.scan(EXTRA, { base, pacote });
  } catch (e) {
    ok(false, "bytes ao acaso: " + e.message);
    break;
  }
}
ok(true, "");
ok(vdf('"A" { "B" "c\\\\d" }').a.b === "c\\d", "VDF em texto");
let e = 0;
try {
  bin(Buffer.from([0, 65]), 0);
} catch {
  e = 1;
}
ok(e, "binário cortado dá erro, não trava");
// Steam sem jogos, e nenhuma Steam: listas vazias, sem erro
const v = pasta();
fs.mkdirSync(v + "/userdata/1/config", { recursive: true });
fs.mkdirSync(v + "/steamapps");
process.env.HOME = process.env.USERPROFILE = v;
r = steam.scan([v], { base });
ok(r.pastas.some(p => p.tipo === "steam") && !r.ids.length && !r.roleta.length, "Steam sem jogos");
if (process.platform !== "win32") ok(!steam.scan([], { base }).pastas.length, "nenhuma Steam"); // no Windows vem do registro
fs.rmSync(v, { recursive: true });
fs.rmSync(h, { recursive: true });
fim();
