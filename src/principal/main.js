// Mystery Game Tournament: janela, torneio salvo em disco e abertura dos jogos pela Steam.
const { app, BrowserWindow, ipcMain, session, shell, utilityProcess } = require("electron");
const fs = require("fs"),
  path = require("path"),
  { spawn, execFile } = require("child_process");
const TELA = path.join(__dirname, "..", "tela");
const LINUX = process.platform === "linux";
if (process.env.MGT_DADOS) app.setPath("userData", process.env.MGT_DADOS);
// Modo Jogo (gamescope): X11, porque ele cuida do foco por ali. Desktop com Wayland: nativo, porque em X11 o vídeo travava.
const GAMESCOPE = process.env.XDG_CURRENT_DESKTOP === "gamescope" || !!process.env.GAMESCOPE_WAYLAND_DISPLAY;
if (LINUX)
  app.commandLine.appendSwitch(
    "ozone-platform",
    !GAMESCOPE && process.env.WAYLAND_DISPLAY ? "wayland" : "x11",
  );
for (const x of ["disable-background-networking", "disable-component-update", "disable-domain-reliability"])
  app.commandLine.appendSwitch(x); // o navegador embutido não faz conexões por conta própria
// Nem nome de site ele resolve: as únicas saídas para a internet são o internet.js e o atualiza.js, em outro processo.
app.commandLine.appendSwitch("host-resolver-rules", "MAP * ~NOTFOUND");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
if (!app.requestSingleInstanceLock()) {
  app.exit(0);
}

const FILE = () => path.join(app.getPath("userData"), "torneio.json");
const idioma = require("./idioma.js");
const diag = require("./diagnostico.js"); // primeiro: ele passa a anotar os erros
const disco = require("./disco.js");
const steam = require("./steam.js");
const pacotes = require("./pacotes.js");
const inet = require("./internet.js");
const atual = require("./instala.js");
const INFO = () => path.join(app.getPath("userData"), "info");
let _base,
  nomesPC = [],
  busca = null;
function base() {
  if (_base === undefined) {
    _base = disco.le(path.join(INFO(), "base.json"));
    if (!_base?.jogos) _base = null;
  }
  return _base;
}
// Internet só a pedido: "tudo" baixa a base; "loja" só procura os atalhos de PC.
// Um pedido por vez; o que chegar no meio espera a vez.
const fila = new Set();
function buscaInfo(oque) {
  if (busca) return fila.add(oque);
  const diz = m => {
    if (win && !win.isDestroyed()) win.webContents.send("info", { ...m, oque });
  };
  let fim = false;
  const acaba = m => {
    if (fim) return;
    fim = true;
    busca = null;
    _base = undefined;
    diz(m);
    const [prox] = fila;
    if (prox) {
      fila.delete(prox);
      buscaInfo(prox);
    }
  };
  busca = utilityProcess.fork(path.join(__dirname, "internet.js"));
  busca.on("message", m => (m.fase === "fim" ? acaba(m) : diz(m)));
  busca.on("exit", c => acaba({ fase: "fim", erro: "parou (" + c + ")" }));
  busca.postMessage({ dir: INFO(), nomes: cfg().loja ? nomesPC : [], base: oque !== "loja" });
}
// Desligou a procura na loja: para na hora, mesmo no meio da lista.
function ligaLoja(liga) {
  setCfg({ ...cfg(), loja: liga });
  if (liga) return;
  fila.delete("loja");
  busca?.postMessage({ para: true });
}
let IDS = new Set(); // só abre o que a leitura da Steam achou
const CFG = () => path.join(app.getPath("userData"), "config.json");
let _cfg = null;
const cfg = () => {
  if (_cfg) return _cfg;
  const c = disco.le(CFG()) || {};
  return (_cfg = {
    pastas: Array.isArray(c.pastas) ? c.pastas.filter(p => typeof p === "string") : [],
    loja: c.loja === true, // procurar atalhos de PC na loja da Steam: só se a pessoa ligou
    versao: c.versao !== false, // procurar versão nova ao abrir: até a pessoa desligar
    idioma: typeof c.idioma === "string" ? c.idioma : null, // "auto" segue o sistema; null = nunca abriu com idiomas
  });
};
// Vale na hora mesmo se o disco recusar; nesse caso só não fica para a próxima vez.
function setCfg(c) {
  _cfg = c;
  try {
    disco.grava(CFG(), JSON.stringify(c, null, 1));
  } catch (e) {
    console.error("configuração:", e.message);
  }
}
const ESPERA = +process.env.MGT_ESPERA || 300; // segundos até desistir de um jogo que não abre
let win,
  watch = null,
  pads = null;

let situacao = "ok"; // como o torneio foi lido; ver recupera() em disco.js
ipcMain.on("load", e => {
  const r = disco.recupera(FILE());
  if (r.situacao !== "ok") situacao = r.situacao;
  e.returnValue = r.dados;
});
ipcMain.on("situacao", e => (e.returnValue = situacao));
ipcMain.on("save", (e, json) => {
  try {
    disco.grava(FILE(), json, true);
    e.returnValue = true;
  } catch (err) {
    console.error("salvar:", err.message);
    e.returnValue = false;
  }
});
ipcMain.on("scan", e => {
  let r;
  try {
    r = steam.scan(cfg().pastas, {
      base: base(),
      loja: disco.le(path.join(INFO(), "loja.json")),
      pacote: disco.le(path.join(app.getPath("userData"), "pacote.json")),
    });
  } catch (err) {
    console.error("steam:", err);
    r = { roleta: [], outros: [], pastas: [], ids: [], pc: [], pacote: 0, erro: err.message };
  }
  IDS = new Set(r.ids);
  nomesPC = r.pc || [];
  r.info = {
    quando: base()?.quando || 0,
    velha: !!base() && base().versao !== inet.VERSAO,
    loja: cfg().loja,
  };
  e.returnValue = r;
});
ipcMain.on("info", (_, oque) => buscaInfo(oque));
ipcMain.on("loja", (_, liga) => ligaLoja(liga === true));
ipcMain.handle("dirs", (_, d) => steam.dirs(d));
ipcMain.handle("pasta+", (_, d) => {
  const p = steam.resolve(String(d));
  if (!p) return null;
  if (!cfg().pastas.includes(p)) setCfg({ ...cfg(), pastas: [...cfg().pastas, p] });
  return p;
});
ipcMain.handle("pasta-", (_, d) => {
  setCfg({ ...cfg(), pastas: cfg().pastas.filter(p => p !== d) });
});
// Regras compartilhadas: procura nas pastas de sempre, sem janela do sistema, que não funciona com controle no Modo Jogo.
const PASTAS = () =>
  process.env.MGT_PACOTES
    ? [process.env.MGT_PACOTES]
    : ["downloads", "desktop", "documents"].map(n => app.getPath(n));
ipcMain.handle("pacotes", () => ({
  lista: pacotes.procura(PASTAS()),
  pastas: PASTAS().map(p => path.basename(p)),
}));
ipcMain.handle("exporta", (_, p) => pacotes.exporta(PASTAS()[0], p));
ipcMain.on("anota", (_, t) => diag.anota(t));
ipcMain.handle("diagnostico", (_, d) => diag.relatorio(d));
ipcMain.handle("gravaDiagnostico", (_, d) =>
  pacotes.gravaNovo(PASTAS()[0], "mystery-game-tournament-diagnostico", ".txt", diag.relatorio(d)),
);
// Versão nova. A procura automática é uma só por abertura, mesmo que a tela recarregue.
let automatica = null;
ipcMain.handle("versaoNova", (_, aPedido) => {
  if (aPedido) return (automatica = atual.procura());
  if (!atual.pode || !cfg().versao) return {};
  return (automatica ??= atual.procura());
});
ipcMain.on("versaoCfg", e => (e.returnValue = { pode: atual.pode, liga: cfg().versao }));
ipcMain.on("versaoLiga", (_, liga) => setCfg({ ...cfg(), versao: liga === true }));
ipcMain.handle("versaoBaixa", () =>
  atual.baixa(m => {
    if (win && !win.isDestroyed()) win.webContents.send("versao", m);
  }),
);
ipcMain.on("versaoCancela", () => atual.cancela());
ipcMain.handle("versaoInstala", () => atual.instala());
// Quem já usava o app antes dos idiomas usava em português: continua assim, mesmo com o sistema em outra língua.
function iniciaIdioma() {
  if (!cfg().idioma) setCfg({ ...cfg(), idioma: fs.existsSync(FILE()) ? "pt-BR" : "auto" });
  idioma.usa(cfg().idioma, app.getPreferredSystemLanguages());
}
ipcMain.on(
  "idioma",
  e => (e.returnValue = { atual: idioma.atual(), auto: cfg().idioma === "auto", lista: idioma.lista() }),
);
// Depois de trocar, a tela recarrega: tudo é lido de novo, já no idioma novo.
ipcMain.on("idiomaTroca", (_, id) => {
  setCfg({ ...cfg(), idioma: idioma.IDIOMAS.includes(id) ? id : "auto" });
  idioma.usa(cfg().idioma, app.getPreferredSystemLanguages());
  win.webContents.reload();
});
ipcMain.on("reload", () => win.webContents.reload());
ipcMain.on("gamescope", e => {
  e.returnValue = GAMESCOPE;
});
ipcMain.on("versao", e => (e.returnValue = require("../../package.json").version));
ipcMain.on("quit", () => app.quit());
ipcMain.on("unlock", () => {
  if (watch && !watch.seen) watch.quieto = true;
  else stopWatch();
  pads?.resume();
}); // desistiu de esperar: se o jogo abrir mesmo assim, trava de novo

// ---- o jogo esta aberto? (a Steam poe AppId=NNN na linha de comando de quem ela abre)
function running(appid) {
  if (LINUX) {
    for (const p of fs.readdirSync("/proc")) {
      if (!/^\d+$/.test(p)) continue;
      try {
        if (
          fs
            .readFileSync(`/proc/${p}/cmdline`, "latin1")
            .split("\0")
            .includes("AppId=" + appid)
        )
          return Promise.resolve(true);
      } catch {}
    }
    return Promise.resolve(false);
  }
  return new Promise(ok =>
    execFile(
      "reg",
      ["query", "HKCU\\Software\\Valve\\Steam", "/v", "RunningAppID"],
      { windowsHide: true },
      (e, out) => {
        const m = /0x([0-9a-f]+)/i.exec(out || "");
        ok(!e && !!m && parseInt(m[1], 16) === Number(appid));
      },
    ),
  );
}
function stopWatch() {
  if (watch) clearInterval(watch.t);
  watch = null;
}
function send(st) {
  if (st === "aberto") pads?.pause();
  else pads?.resume(); // com o jogo aberto, nem lê os controles
  diag.anota("jogo: " + st);
  if (win && !win.isDestroyed()) win.webContents.send("game", st);
}
// Linux: a Steam do sistema ou, se não houver, a do Flatpak.
async function chamaSteam(url) {
  const env = { ...process.env };
  delete env.LD_PRELOAD;
  delete env.LD_LIBRARY_PATH;
  const jeitos = process.env.MGT_STEAM
    ? [[process.env.MGT_STEAM]]
    : [["steam"], ["flatpak", "run", "com.valvesoftware.Steam"]];
  for (const [i, [cmd, ...args]] of jeitos.entries())
    try {
      const c = spawn(cmd, [...args, url], { env, stdio: "ignore", detached: true });
      await new Promise((ok, no) => {
        c.once("spawn", ok);
        c.once("error", no);
      });
      return c.unref();
    } catch (e) {
      if (e.code !== "ENOENT" || i === jeitos.length - 1) throw e;
    }
}
ipcMain.handle("launch", async (_, id) => {
  if (!IDS.has(String(id))) return false;
  const n = BigInt(id),
    appid = String(n > 0xffffffffn ? n >> 32n : n),
    url = `steam://rungameid/${id}`;
  try {
    if (LINUX) await chamaSteam(url);
    else await shell.openExternal(url);
  } catch (err) {
    console.error("steam:", err.message);
    return false;
  }
  diag.anota("jogo: pedi à Steam para abrir " + (n > 0xffffffffn ? "um atalho" : "um jogo da loja"));
  stopWatch();
  const w = (watch = { t: null, t0: Date.now(), seen: false, gone: 0, busy: false, pula: 0 });
  w.t = setInterval(async () => {
    if (w.busy || w.pula-- > 0) return;
    w.busy = true;
    const on = await running(appid);
    w.busy = false;
    if (watch !== w) return;
    if (on) {
      w.gone = 0;
      if (!w.seen) {
        w.seen = true;
        send("aberto");
      }
    } else if (w.seen) {
      if (++w.gone >= 2) {
        stopWatch();
        send("fechou");
      }
    } else {
      const s = (Date.now() - w.t0) / 1000; // sem rede a Steam pode levar mais de 40 s e ainda fazer uma pergunta
      if (s > ESPERA) {
        // avisa e destrava, mas segue vigiando mais devagar: atualização ou shaders podem passar disso,
        // e se o jogo abrir depois o controle precisa travar aqui
        if (!w.quieto) send("nao-abriu");
        w.quieto = true;
        w.pula = 4;
      } else if (s > 12 && !w.aviso) {
        w.aviso = true;
        if (!w.quieto) send("demora");
      }
    }
  }, 1000);
  return true;
});

app.whenReady().then(() => {
  iniciaIdioma();
  atual.limpa();
  // antes da janela: o corretor ortográfico baixa um dicionário do Google assim que ela nasce
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setSpellCheckerLanguages([]);
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreen: !process.env.MGT_JANELA,
    backgroundColor: "#150b1c",
    autoHideMenuBar: true,
    icon: path.join(TELA, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: false,
      spellcheck: false,
    },
  });
  win.removeMenu();
  // A janela não tem o que buscar na internet.
  const ses = win.webContents.session;
  ses.webRequest.onBeforeRequest((d, ok) => ok({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));
  const zoom = () => {
    const [w, h] = win.getContentSize();
    win.webContents.setZoomFactor(Math.max(0.6, Math.min(w / 1280, h / 800)));
  }; // mesma cara no Deck e na TV
  win.on("resize", zoom);
  win.webContents.on("did-finish-load", zoom);
  win.webContents.on("before-input-event", (e, k) => {
    if (k.type === "keyDown" && k.key === "F11") win.setFullScreen(!win.isFullScreen());
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", e => e.preventDefault());
  if (LINUX)
    win.webContents.on("did-finish-load", () => {
      if (pads) pads.again();
      else
        pads = require("./pads-linux.js")(st => {
          if (!win.isDestroyed()) win.webContents.send("pads", st);
        });
    });
  win.loadFile(path.join(TELA, "index.html"));
});
app.on("second-instance", () => {
  if (win) {
    win.show();
    win.focus();
  }
});
app.on("window-all-closed", () => app.quit());
