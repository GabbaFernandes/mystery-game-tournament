// Lê a Steam do PC (so leitura, sem internet): jogos instalados, atalhos, categorias e capas.
const fs = require("fs"),
  path = require("path"),
  os = require("os"),
  zlib = require("zlib");
const { pathToFileURL } = require("url"),
  { execFileSync } = require("child_process");
const { decide, dados, norm, genero, GEN_STEAM } = require("./internet.js");
const { vdf, bin } = require("./vdf.js");
const { TX } = require("./idioma.js");
// Textos e correções por jogo não vêm com o app. Se a pessoa tiver um pacote.json na pasta de dados, o main.js passa aqui.
let PACOTE = { jogos: [], correcoes: [] };
const txt = f => {
  try {
    return fs.readFileSync(f, "utf8");
  } catch {
    return "";
  }
};
const ls = d => {
  try {
    return fs.readdirSync(d);
  } catch {
    return [];
  }
};
const isDir = d => {
  try {
    return fs.statSync(d).isDirectory();
  } catch {
    return false;
  }
};

/* ---------- pastas ---------- */
function auto() {
  const h = os.homedir();
  let c;
  if (process.platform === "win32") {
    c = [];
    try {
      // em UTF-8 (65001): na página de código normal do Windows, pasta com acento sai trocada
      const o = execFileSync(
        "cmd",
        ["/d", "/c", "chcp 65001>nul & reg query HKCU\\Software\\Valve\\Steam /v SteamPath"],
        {
          encoding: "utf8",
          windowsHide: true,
        },
      );
      const m = /REG_SZ\s+(.+)/.exec(o);
      if (m) c.push(path.normalize(m[1].trim()));
    } catch {}
    c.push("C:\\Program Files (x86)\\Steam");
  } else
    c = [
      h + "/.local/share/Steam",
      h + "/.steam/steam",
      h + "/.var/app/com.valvesoftware.Steam/.local/share/Steam",
      h + "/snap/steam/common/.local/share/Steam",
      h + "/Library/Application Support/Steam",
    ];
  return c;
}
// "steam" = instalação completa; "biblioteca" = só jogos (outro HD); null = não e nada disso
function kind(d) {
  if (isDir(path.join(d, "userdata")) && isDir(path.join(d, "steamapps"))) return "steam";
  if (isDir(path.join(d, "steamapps"))) return "biblioteca";
  return null;
}
// aceita a pasta certa, uma de dentro (steamapps, common...) ou a que contem "Steam"/"SteamLibrary"
function resolve(d) {
  let p = path.resolve(d);
  for (let i = 0; i < 4; i++) {
    if (kind(p)) return p;
    const up = path.dirname(p);
    if (up === p || (i === 0 && !/steam|common|userdata/i.test(p))) break;
    p = up;
  }
  for (const s of ["Steam", "SteamLibrary", "steam"]) if (kind(path.join(d, s))) return path.join(d, s);
  return null;
}
const real = d => {
  try {
    return fs.realpathSync.native(d); // no Windows, também acerta maiúsculas e minúsculas
  } catch {
    return d;
  }
};

/* ---------- arquivos da Steam ---------- */
function appinfo(root, want) {
  // categorias dos jogos instalados
  const out = new Map(),
    dir = path.join(root, "appcache", "appinfo");
  const take = (id, b, p, keys) => {
    for (const q of p)
      try {
        const d = bin(b, q, keys);
        if (d.appinfo) {
          out.set(id, d.appinfo.common || {});
          return;
        }
      } catch {}
  };
  const names = (b, p, n) => {
    const k = [];
    for (let i = 0; i < n; i++) {
      const e = b.indexOf(0, p);
      if (e < 0) break;
      k.push(b.toString("utf8", p, e));
      p = e + 1;
    }
    return k;
  };
  for (const f of ls(dir))
    if (/^appinfo_.*\.vdf$/.test(f))
      try {
        // cliente novo: 256 arquivos
        const b = fs.readFileSync(path.join(dir, f));
        if (b.readUInt32LE(0) !== 0x0756442a) continue;
        const n = b.readUInt32LE(16),
          es = b.readUInt32LE(20),
          nk = b.readUInt32LE(24),
          ss = b.readUInt32LE(28),
          st = 44 + es,
          base = st + ss;
        let keys;
        for (let j = 0; j < n; j++) {
          const o = 44 + j * (es / n),
            id = b.readUInt32LE(o);
          if (!want.has(id)) continue;
          keys = keys || names(b, st, nk);
          const p = base + b.readUInt32LE(o + 4);
          take(id, b, [p + 20, p], keys);
        }
      } catch {}
  try {
    // cliente anterior: um arquivo só
    const b = fs.readFileSync(path.join(root, "appcache", "appinfo.vdf")),
      mg = b.readUInt32LE(0);
    let p = 8,
      keys = null;
    if (mg === 0x07564429) {
      const o = Number(b.readBigInt64LE(8));
      keys = names(b, o + 4, b.readUInt32LE(o));
      p = 16;
    } else if (mg !== 0x07564428) throw 0;
    for (;;) {
      const id = b.readUInt32LE(p);
      if (!id) break;
      const sz = b.readUInt32LE(p + 4);
      if (want.has(id) && !out.has(id)) take(id, b, [p + 68], keys);
      p += 8 + sz;
    }
  } catch {}
  return out;
}
function users(root) {
  // a conta em uso; sem certeza, todas
  const all = ls(path.join(root, "userdata")).filter(u => /^\d+$/.test(u) && u !== "0");
  const us = Object.entries(vdf(txt(path.join(root, "config", "loginusers.vdf"))).users || {})
    .filter(([id]) => /^\d{17}$/.test(id))
    .sort(
      (a, b) =>
        (+b[1].mostrecent || 0) - (+a[1].mostrecent || 0) || (+b[1].timestamp || 0) - (+a[1].timestamp || 0),
    );
  if (us[0]) {
    const id = String(BigInt(us[0][0]) - 76561197960265728n);
    if (all.includes(id)) return [id];
  }
  return all;
}

/* ---------- nomes ---------- */
const ARCADE =
  /^(arcade|fbneo|fba|mame.*|neogeo|cps\d?|naomi.*|atomiswave|cave|model[23]|supermodel|daphne)$/;
const ALIAS = {
  genesis: "megadrive",
  megadrivejp: "megadrive",
  sfc: "snes",
  snesna: "snes",
  satellaview: "snes",
  famicom: "nes",
  gamecube: "gc",
  psone: "psx",
  ps1: "psx",
  saturnjp: "saturn",
  dc: "dreamcast",
  gameboy: "gb",
  n3ds: "3ds",
};
const PLAT = {
  arcade: "Arcade",
  megadrive: "Mega Drive",
  mastersystem: "Master System",
  snes: "Super Nintendo",
  n64: "Nintendo 64",
  gc: "GameCube",
  wii: "Wii",
  wiiu: "Wii U",
  switch: "Switch",
  gb: "Game Boy",
  gbc: "Game Boy Color",
  gba: "Game Boy Advance",
  nds: "Nintendo DS",
  "3ds": "Nintendo 3DS",
  psx: "PlayStation",
  ps2: "PlayStation 2",
  ps3: "PlayStation 3",
  psp: "PSP",
  psvita: "PS Vita",
  saturn: "Saturn",
  dreamcast: "Dreamcast",
  xbox: "Xbox",
  xbox360: "Xbox 360",
  remoteplay: "Streaming",
};
function origem(cmd) {
  const m = /[\\/]roms[\\/]([^\\/"]+)[\\/]([^"]*)/i.exec(cmd);
  if (m) {
    let s = m[1].toLowerCase();
    s = ALIAS[s] || s;
    return {
      sis: ARCADE.test(s) ? "arcade" : s,
      nucleo: (/(\w+)_libretro/i.exec(cmd) || [])[1] || "", // emulador dentro do RetroArch
      rom: path.parse(m[2].split(/[\\/]/).pop()).name.toLowerCase(),
    };
  }
  if (/model-?2|supermodel/i.test(cmd))
    return { sis: "arcade", rom: (/"([\w-]+)"\s*$/.exec(cmd.trim()) || [])[1] || "" };
  return { sis: null, rom: "" };
}
const PORTATIL = /^(gb|gbc|gba|nds|3ds|psp|psvita|gamegear|ngp|ngpc|wonderswan)$/;
const casa = (k, j) => {
  if (j.loja && (j.local === "nao" || j.local === "coop")) return 0; // na loja, vale o que a Steam diz
  const sis =
    k.sistema === "*"
      ? !PORTATIL.test(j.sis || "")
      : j.sis === null || j.sis === k.sistema || (k.sistema === "arcade" && j.sis === "dreamcast");
  if (!sis) return 0;
  if (k.roms && j.sis === "arcade" && j.rom && k.roms.includes(j.rom)) return 2;
  const n = norm(j.nome);
  return n === norm(k.nome) || k.nomes?.includes(n) || (k.comeco && n.startsWith(k.comeco)) ? 1 : 0;
};

/* ---------- leitura ---------- */
let FORA = new Map();
function veredito(j) {
  // versus | coop | solo | link | reveza | portatil | duvida (com motivo) | null = nunca vi
  if (j.loja) return { local: j.local };
  const w = decide(web.base, web.loja, j);
  if (PORTATIL.test(j.sis || "")) return { local: "portatil" };
  const x = FORA.get(j.sis + ":" + norm(j.nome));
  if (x && !(x.local === "duvida" && j.sis === null && w?.local === "versus"))
    return { local: x.local, motivo: x.motivo };
  return w || { local: null };
}
const generoDe = j =>
  j.genero ||
  (j.sis === null
    ? (web.loja?.[norm(j.nome)]?.gen || []).map(x => GEN_STEAM[x]).find(Boolean)
    : genero(web.base, j)) ||
  "outro";
const CAPA = /\.(png|jpe?g|webp)$/i;
function capaAtalho(grid, files, id) {
  for (const b of [id + "p", id])
    for (const e of [".png", ".jpg", ".jpeg", ".webp"])
      if (files.has(b + e)) return pathToFileURL(path.join(grid, b + e)).href;
  return null;
}
function capaSteam(root, id, quais = [/^library_(600x900|capsule)/, /header/]) {
  const d = path.join(root, "appcache", "librarycache", String(id));
  for (const w of quais)
    for (const x of [".", ...ls(d)]) {
      const dd = path.join(d, x);
      if (x !== "." && CAPA.test(x)) continue;
      const f = ls(dd).find(n => w.test(n) && CAPA.test(n));
      if (f) return pathToFileURL(path.join(dd, f)).href;
    }
  return null;
}

// Faz algo com cada item. Um registro estranho é pulado, em vez de derrubar a biblioteca inteira.
function cada(lista, fn) {
  for (const x of lista)
    try {
      fn(x);
    } catch (e) {
      console.error("steam: pulei um registro:", e.message);
    }
}
// Pastas da Steam: as automáticas e as que a pessoa apontou.
function achaPastas(extras) {
  const pastas = [],
    vistas = new Set();
  const add = (d, extra) => {
    const r = real(d);
    if (vistas.has(r)) return;
    const k = kind(d);
    if (!k && !extra) return;
    vistas.add(r);
    pastas.push({ pasta: d, tipo: k, extra, n: 0 });
  };
  auto().forEach(d => add(d, false));
  extras.forEach(d => add(d, true));
  return pastas;
}
const EU = /[\\/]mgt\.py|mystery.?game.?tournament/i; // o atalho do próprio app
// Atalhos que a pessoa pôs na Steam (shortcuts.vdf).
function leAtalhos(pasta, push) {
  for (const u of users(pasta)) {
    const cfg = path.join(pasta, "userdata", u, "config"),
      grid = path.join(cfg, "grid"),
      files = new Set(ls(grid));
    let s = {};
    try {
      s = bin(fs.readFileSync(path.join(cfg, "shortcuts.vdf")), 0).shortcuts || {};
    } catch {}
    cada(Object.values(s), x => {
      const nome = String(x.appname ?? "").trim(),
        exe = String(x.exe ?? ""),
        cmd = exe + " " + String(x.launchoptions ?? "");
      if (!nome || x.ishidden || /[\\/]roms[\\/]remoteplay[\\/]/i.test(cmd) || EU.test(exe + nome)) return;
      const a = Number(x.appid) || (zlib.crc32(exe + nome) | 0x80000000) >>> 0;
      push({
        steam: String((BigInt(a) << 32n) | 0x2000000n),
        nome: nome.replace(/_/g, " ").trim(),
        capa: capaAtalho(grid, files, a),
        logo: files.has(a + "_logo.png") ? pathToFileURL(path.join(grid, a + "_logo.png")).href : null,
        local: null,
        ...origem(cmd),
      });
    });
  }
}
// Jogos da loja instalados, em todas as bibliotecas: Map de id para {p, nome}.
function leInstalados(pastas) {
  const bibs = [],
    lidas = new Set(),
    inst = new Map();
  for (const p of pastas) {
    if (!p.tipo) continue;
    bibs.push([p, p.pasta]);
    const l = vdf(txt(path.join(p.pasta, "steamapps", "libraryfolders.vdf"))).libraryfolders || {};
    for (const x of Object.values(l)) if (typeof x.path === "string") bibs.push([p, x.path]);
  }
  for (const [p, b] of bibs) {
    const d = path.join(b, "steamapps");
    if (lidas.has(real(d))) continue;
    lidas.add(real(d));
    cada(ls(d), f => {
      const m = /^appmanifest_(\d+)\.acf$/.exec(f);
      if (!m) return;
      const st = vdf(txt(path.join(d, f))).appstate;
      if (st && +st.stateflags & 4) inst.set(+m[1], { p, nome: String(st.name ?? "") }); // 4 = instalado por inteiro
    });
  }
  return inst;
}
// Jogo da loja no formato do app. c = o que a própria Steam sabe dele (appinfo); null se não é jogo.
function jogoDaLoja(id, nome, c, raizes) {
  const ehJogo = c
    ? String(c.type).toLowerCase() === "game"
    : !/^(Proton|Steam Linux Runtime|Steamworks|SteamVR)/i.test(nome);
  if (!ehJogo) return null;
  const cat = k => !!c?.category?.["category_" + k]; // 37 = versus na mesma tela, 24 = tela compartilhada, 39 = coop
  const acha = quais => raizes.reduce((r, p) => r || capaSteam(p.pasta, id, quais), null);
  return {
    genero:
      GEN_STEAM[c?.primary_genre] ||
      Object.values(c?.genres || {})
        .map(x => GEN_STEAM[x])
        .find(Boolean),
    steam: String(id),
    nome: String(c?.name || nome || TX.jogos.semNome(id)),
    capa: acha(),
    logo: acha([/^logo\.png$/]),
    sis: null,
    rom: "",
    loja: true,
    local: !c ? null : cat(37) || (cat(24) && !cat(39)) ? "versus" : cat(39) || cat(24) ? "coop" : "nao",
  };
}
const plataforma = j =>
  j.loja ? "Steam" : j.sis === "nes" ? TX.comum.nes : PLAT[j.sis] || (j.sis ? j.sis.toUpperCase() : "PC");
// Como reconhecer o mesmo jogo em outro PC (ver regras.js). k = entrada do pacote deste PC, se houver.
function chavesDe(j, k) {
  const c = n => (j.sis || "pc") + ":" + (norm(n) || n.toLowerCase().trim()); // nome sem letra latina fica como está
  return [
    ...new Set([
      ...(k ? ["id:" + k.id, c(k.nome)] : []),
      c(j.nome),
      ...(j.sis === "arcade" && j.rom ? ["arcade:#" + j.rom] : []),
    ]),
  ];
}
// O que vale para qualquer jogo da Steam, com ou sem pacote.
const comum = (j, k) => ({
  genero: generoDe(j),
  nome: j.nome,
  plat: plataforma(j),
  steam: j.steam,
  cover: j.capa,
  logo: j.logo,
  ficha: j.sis === "arcade" && !!j.nucleo,
  nucleo: j.nucleo || "",
  chaves: chavesDe(j, k),
  ...dados(web.base, j),
});
// Entradas do pacote.json deste PC: têm id fixo e correções. Anota em usados os jogos da Steam que elas cobrem.
function doPacote(jogos, usados) {
  const l = [];
  cada(PACOTE.jogos, k => {
    const { id, nome, genero, regras, dica } = k;
    if (k.fisico) {
      const { emoji, cor } = k;
      l.push({ id, nome, genero, regras, dica, emoji, cor, plat: TX.comum.jogoFisico, pacote: true });
      return;
    }
    const j = jogos
      .map(j => [casa(k, j), j])
      .filter(x => x[0])
      .sort((a, b) => b[0] - a[0])[0]?.[1];
    if (!j) return;
    usados.add(j.steam);
    const pc = j.loja && k.plataforma; // versão de PC: plataforma e dica eram da máquina original
    const g = { ...comum(j, k), id, nome, regras, pacote: true, botoes: k.botoes?.[j.nucleo] };
    if (genero) g.genero = genero;
    if (!pc) Object.assign(g, { dica, plat: k.plataforma || g.plat });
    l.push(g);
  });
  return l;
}
const lista = (l, ok) => (Array.isArray(l) ? l.filter(x => x && ok(x)) : []);
let web = {};
// Lê tudo. w = {base, loja, pacote}: informações já baixadas e o pacote deste PC.
// roleta = com versus; outros = sem versus ou em dúvida; ids = o que o app pode abrir; pc = atalhos de PC.
function scan(extras = [], w = {}) {
  web = w;
  const texto = x => typeof x.nome === "string";
  PACOTE = {
    jogos: lista(web.pacote?.jogos, x => texto(x) && typeof x.id === "string"),
    correcoes: lista(web.pacote?.correcoes, texto),
  };
  FORA = new Map(PACOTE.correcoes.map(x => [x.sistema + ":" + norm(x.nome), x]));
  const pastas = achaPastas(extras),
    raizes = pastas.filter(p => p.tipo === "steam"),
    jogos = [],
    ids = new Set();
  const push = (p, j) => {
    if (ids.has(j.steam)) return;
    ids.add(j.steam);
    p.n++;
    jogos.push(j);
  };
  for (const p of raizes) leAtalhos(p.pasta, j => push(p, j));
  const inst = leInstalados(pastas),
    info = new Map();
  for (const r of raizes)
    for (const [k, v] of appinfo(r.pasta, new Set(inst.keys()))) if (!info.has(k)) info.set(k, v);
  cada(inst, ([id, { p, nome }]) => {
    const j = jogoDaLoja(id, nome, info.get(id), raizes);
    if (j) push(p, j);
  });
  const usados = new Set(),
    roleta = doPacote(jogos, usados),
    outros = [];
  cada(jogos, j => {
    if (usados.has(j.steam)) return;
    const g = { id: "s" + j.steam, ...comum(j), ...veredito(j) };
    (g.local === "versus" ? roleta : outros).push(g);
  });
  outros.sort((a, b) => a.plat.localeCompare(b.plat) || a.nome.localeCompare(b.nome));
  return {
    roleta,
    outros,
    pastas,
    ids: [...ids],
    pacote: PACOTE.jogos.filter(k => k.regras).length,
    pc: jogos.filter(j => !j.loja && j.sis === null).map(j => j.nome),
  };
}

/* ---------- escolher pasta ---------- */
function atalhosDePasta() {
  if (process.platform === "win32")
    return "CDEFGHIJKLMNOPQRSTUVWXYZ"
      .split("")
      .map(l => l + ":\\")
      .filter(isDir);
  const o = [os.homedir()];
  const u = os.userInfo().username;
  for (const b of ["/run/media/" + u, "/run/media", "/media/" + u, "/mnt", "/var/mnt"])
    for (const n of ls(b)) if (n !== u && isDir(path.join(b, n))) o.push(path.join(b, n));
  const v = new Set();
  return o.filter(d => {
    const r = real(d);
    return !v.has(r) && v.add(r);
  });
}
function dirs(d) {
  if (!d)
    return {
      pasta: null,
      acima: null,
      ok: null,
      lista: atalhosDePasta().map(p => ({ p, n: p, s: !!kind(p) })),
    };
  const up = path.dirname(d);
  const lista = ls(d)
    .filter(n => isDir(path.join(d, n)) && (!n.startsWith(".") || /^\.(steam|local|var)$/.test(n)))
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 400)
    .map(n => ({ p: path.join(d, n), n, s: !!kind(path.join(d, n)) }));
  return { pasta: d, acima: up === d ? null : up, ok: resolve(d) ? kind(resolve(d)) : null, lista };
}
module.exports = { scan, resolve, dirs, kind };
