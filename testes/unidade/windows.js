// Só no Windows: o main.js percebe pelo registro da Steam que um jogo abriu e fechou. O Electron aqui é de mentira.
const { ok, fim, pasta } = require("../apoio/conta.js");
if (process.platform !== "win32") {
  ok(true, "");
  fim();
}
const { execFileSync } = require("child_process"),
  Module = require("module"),
  EventEmitter = require("events"),
  path = require("path"),
  fs = require("fs");
const CHAVE = "HKCU\\Software\\Valve\\Steam",
  roda = (...a) => execFileSync("reg", a, { stdio: "pipe" }),
  le = v => {
    try {
      return /REG_\w+\s+(.*)/.exec(String(roda("query", CHAVE, "/v", v)))[1].trim();
    } catch {
      return null;
    }
  };
// só num PC de testes: mexe no registro da Steam. Com a Steam instalada, não roda
if (le("SteamPath") && !process.env.MGT_PC_DE_TESTE) {
  console.log("pulado: há uma Steam neste PC");
  ok(true, "");
  fim();
}
const h = pasta(),
  st = path.join(h, "Steam de Teste"),
  dados = path.join(h, "dados"),
  sl = ms => new Promise(r => setTimeout(r, ms));
require("../apoio/biblioteca.js").monta(h, dados);
fs.renameSync(path.join(h, ".local/share/Steam"), st);
const marca = id => roda("add", CHAVE, "/v", "RunningAppID", "/t", "REG_DWORD", "/d", String(id), "/f");
const abertos = [],
  eventos = [],
  trata = {},
  ouve = {};
const app = Object.assign(new EventEmitter(), {
  setPath() {},
  getPath: () => dados,
  getPreferredSystemLanguages: () => ["pt-BR"],
  commandLine: { appendSwitch() {} },
  requestSingleInstanceLock: () => true,
  whenReady: () => Promise.resolve(),
  exit() {},
  quit() {},
});
// responde a qualquer coisa que o main.js peça à janela, e guarda os avisos de jogo
const nada = new Proxy(function () {}, {
  get: (_, k) => (k === "then" || k === Symbol.toPrimitive ? undefined : nada),
  apply: () => nada,
  set: () => true,
});
const web = new Proxy(
  {},
  { get: (_, k) => (k === "send" ? (c, x) => c === "game" && eventos.push(x) : nada) },
);
const Janela = function () {
  return new Proxy(
    {},
    { get: (_, k) => (k === "webContents" ? web : k === "isDestroyed" ? () => false : nada) },
  );
};
const falso = {
  app,
  BrowserWindow: Janela,
  ipcMain: { on: (n, f) => (ouve[n] = f), handle: (n, f) => (trata[n] = f) },
  session: nada,
  shell: { openExternal: async u => abertos.push(u) },
  utilityProcess: {},
};
const carrega = Module._load;
Module._load = (n, ...r) => (n === "electron" ? falso : carrega(n, ...r));
(async () => {
  marca(0);
  roda("add", CHAVE, "/v", "SteamPath", "/d", st.replace(/\\/g, "/").toLowerCase(), "/f");
  require("../../src/principal/main.js");
  await sl(100);
  const ev = {};
  ouve.scan(ev);
  const ids = ev.returnValue.ids;
  ok(ids.length > 50, "acha a Steam pelo registro: " + ids.length);
  ok((await trata.launch(null, "123456")) === false && !abertos.length, "id desconhecido não abre");
  for (const id of [ids.find(i => i.length > 12), ids.find(i => i.length <= 12)]) {
    const n = BigInt(id);
    eventos.length = 0;
    ok(await trata.launch(null, id), "abre");
    ok(abertos.pop() === "steam://rungameid/" + id, "endereço certo");
    await sl(1500);
    ok(!eventos.length, "ainda não abriu");
    marca(n > 0xffffffffn ? n >> 32n : n);
    await sl(2500);
    ok(eventos.join() === "aberto", id + " percebe que abriu: " + eventos);
    marca(0);
    await sl(4000);
    ok(eventos.join() === "aberto,fechou", id + " percebe que fechou: " + eventos);
  }
  roda("delete", CHAVE, "/v", "RunningAppID", "/f");
  roda("delete", CHAVE, "/v", "SteamPath", "/f");
  fs.rmSync(h, { recursive: true, force: true });
  fim();
})().catch(e => {
  ok(false, e.stack);
  fim();
});
