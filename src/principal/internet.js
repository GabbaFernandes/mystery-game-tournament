// Informacoes dos jogos vindas da internet, guardadas no PC para funcionar sem rede.
//  - consoles e arcades: base publica do LaunchBox (baixa inteira; nenhum nome de jogo sai do PC)
//  - atalhos de PC: loja da Steam (envia o nome do atalho). DESLIGADO de fábrica: só com a permissão da pessoa
// Nada aqui roda sozinho: só quando a pessoa aperta o botão.
// Roda em processo separado (utilityProcess), porque o arquivo aberto passa de 500 MB.
const fs = require("fs"),
  path = require("path"),
  zlib = require("zlib");
const disco = require("./disco.js");
const { pipeline } = require("stream/promises"),
  { Readable, Transform } = require("stream");
const URL_LB = process.env.MGT_BASE || "https://gamesdb.launchbox-app.com/Metadata.zip";
const LOJA = process.env.MGT_LOJA || "https://store.steampowered.com";
const VERSAO = 2;
const SIS = {
  "Nintendo Entertainment System": "nes",
  "Super Nintendo Entertainment System": "snes",
  "Nintendo 64": "n64",
  "Nintendo GameCube": "gc",
  "Nintendo Wii": "wii",
  "Nintendo Wii U": "wiiu",
  "Nintendo Switch": "switch",
  "Sega Genesis": "megadrive",
  "Sega Master System": "mastersystem",
  "Sega Saturn": "saturn",
  "Sega Dreamcast": "dreamcast",
  "Sega CD": "segacd",
  "Sega 32X": "sega32x",
  "Sony Playstation": "psx",
  "Sony Playstation 2": "ps2",
  "Sony Playstation 3": "ps3",
  "Microsoft Xbox": "xbox",
  "Microsoft Xbox 360": "xbox360",
  "NEC TurboGrafx-16": "pcengine",
  "NEC TurboGrafx-CD": "pcenginecd",
  "3DO Interactive Multiplayer": "3do",
  "Atari 2600": "atari2600",
  "Atari 7800": "atari7800",
  "Atari Jaguar": "atarijaguar",
  "SNK Neo Geo AES": "neogeoaes",
  "SNK Neo Geo CD": "neogeocd",
  Arcade: "arcade",
  "Nintendo Game Boy": "gb",
  "Nintendo Game Boy Color": "gbc",
  "Nintendo Game Boy Advance": "gba",
  "Nintendo DS": "nds",
  "Nintendo 3DS": "3ds",
  "Sony PSP": "psp",
  "Sony Playstation Vita": "psvita",
  "Sega Game Gear": "gamegear",
};
const norm = s =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[([][^)\]]*[)\]]/g, "")
    .replace(/&/g, "and")
    .replace(/^\s*the\b/, "")
    .replace(/[^a-z0-9]/g, "");
const un = s =>
  !s.includes("&")
    ? s
    : s
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
        .replace(/&amp;/g, "&");
const solta = s => Buffer.from(s).toString(); // copia curta: sem isto cada nome segura na memória o pedaço inteiro do arquivo
const bruto = (b, t) => {
  const i = b.indexOf("<" + t + ">");
  if (i < 0) return "";
  const s = i + t.length + 2,
    e = b.indexOf("</" + t + ">", s);
  return e < 0 ? "" : b.slice(s, e);
};
const tag = (b, t) => {
  const i = b.indexOf("<" + t + ">");
  if (i < 0) return "";
  const s = i + t.length + 2,
    e = b.indexOf("</" + t + ">", s);
  return e < 0 ? "" : un(b.slice(s, e));
};

function entradas(f) {
  // índice do zip
  const fd = fs.openSync(f, "r");
  try {
    const n = fs.fstatSync(fd).size,
      t = Buffer.alloc(Math.min(n, 66000));
    fs.readSync(fd, t, 0, t.length, n - t.length);
    const e = t.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    if (e < 0) throw Error("arquivo incompleto");
    const c = Buffer.alloc(t.readUInt32LE(e + 12));
    fs.readSync(fd, c, 0, c.length, t.readUInt32LE(e + 16));
    const o = {};
    for (let p = 0; p + 46 <= c.length && c.readUInt32LE(p) === 0x02014b50; ) {
      const nl = c.readUInt16LE(p + 28),
        nome = c.toString("utf8", p + 46, p + 46 + nl),
        off = c.readUInt32LE(p + 42),
        h = Buffer.alloc(30);
      fs.readSync(fd, h, 0, 30, off);
      o[nome] = { ini: off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), tam: c.readUInt32LE(p + 20) };
      p += 46 + nl + c.readUInt16LE(p + 30) + c.readUInt16LE(p + 32);
    }
    return o;
  } finally {
    fs.closeSync(fd);
  }
}
async function blocos(f, e, fim, cada) {
  // lê o XML em pedaços, sem carregar tudo
  if (!e) throw Error("base mudou de formato");
  const s = fs
    .createReadStream(f, { start: e.ini, end: e.ini + e.tam - 1, highWaterMark: 1 << 20 })
    .pipe(zlib.createInflateRaw({ chunkSize: 1 << 20 }));
  s.setEncoding("utf8");
  let r = "";
  for await (const c of s) {
    r += c;
    let i = 0,
      m;
    fim.lastIndex = 0;
    while ((m = fim.exec(r))) {
      cada(r.slice(i, m.index), m[1]);
      i = fim.lastIndex;
    }
    r = r.slice(i);
    if (r.length > 4e6) r = solta(r.slice(-1e5));
  } // o fim do arquivo só tem imagens: não acumular
}
async function indice(zip) {
  const es = entradas(zip),
    jogos = {},
    arc = {},
    porId = new Map(),
    gs = new Map();
  let n = 0;
  const igual = s => {
    let x = gs.get(s);
    if (x === undefined) {
      x = solta(s);
      gs.set(x, x);
    }
    return x;
  };
  const poe = (s, nome, v) => {
    const k = solta(s + ":" + norm(nome));
    if (k.endsWith(":")) return;
    const a = jogos[k];
    if (!a || (v[0] || 0) > (a[0] || 0)) jogos[k] = v;
  };
  await blocos(zip, es["Metadata.xml"], /<\/(Game|GameAlternateName)>/g, (b, t) => {
    if (t === "Game") {
      const s = SIS[tag(b, "Platform")];
      if (!s) return;
      const o = bruto(b, "Overview");
      // [jogadores, coop, generos, pistas do texto: 1 versus, 2 tela dividida]
      const v = [
        +tag(b, "MaxPlayers") || 0,
        tag(b, "Cooperative") === "true" ? 1 : 0,
        igual(tag(b, "Genres")),
        (/\bversus\b|\bvs\.? mode|head[- ]to[- ]head|death ?match|(battle|duel|versus|competition|vs\.?) mode|against (a|your|another|each) (friend|human|other|player)|(two|2)[- ]player (battle|versus|vs|duel|race|competit)/i.test(
          o,
        )
          ? 1
          : 0) | (/split[- ]?screen/i.test(o) ? 2 : 0),
      ];
      poe(s, tag(b, "Name"), v);
      porId.set(+tag(b, "DatabaseID"), [s, v]);
      n++;
    } else {
      const x = porId.get(+tag(b, "DatabaseID"));
      if (x) poe(x[0], tag(b, "AlternateName"), x[1]);
    }
  });
  await blocos(zip, es["Mame.xml"], /<\/(MameFile)>/g, b => {
    const g = tag(b, "Genre");
    if (g) arc[solta(tag(b, "FileName").toLowerCase())] = [igual(tag(b, "PlayMode")), igual(g)];
  });
  if (n < 5000 || Object.keys(arc).length < 5000) throw Error("base mudou de formato");
  return { versao: VERSAO, quando: Date.now(), jogos, arc };
}
const grava = (f, o) => disco.grava(f, JSON.stringify(o));
async function baixaBase(dir, diz) {
  const zip = path.join(dir, "base.zip.tmp");
  try {
    const r = await fetch(URL_LB);
    if (!r.ok) throw Error("HTTP " + r.status);
    const tot = +r.headers.get("content-length") || 0;
    let n = 0,
      u = -1;
    await pipeline(
      Readable.fromWeb(r.body),
      new Transform({
        transform(c, _, k) {
          n += c.length;
          const p = tot ? Math.floor((n / tot) * 100) : 0;
          if (p !== u) {
            u = p;
            diz({ fase: "baixando", p });
          }
          k(null, c);
        },
      }),
      fs.createWriteStream(zip),
    );
    diz({ fase: "lendo" });
    grava(path.join(dir, "base.json"), await indice(zip));
  } finally {
    fs.rmSync(zip, { force: true });
  }
}
let parado = false;
async function loja(dir, nomes) {
  // jogos de PC: confere o nome exato e lê as categorias
  const f = path.join(dir, "loja.json"),
    c = disco.le(f) || {};
  for (const nome of nomes) {
    if (parado) return; // a pessoa desligou no meio
    const k = norm(nome);
    if (!k || (c[k] && c[k].gen !== undefined && Date.now() - c[k].quando < 30 * 864e5)) continue;
    const j = async u => {
      const r = await fetch(u, { signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw Error("HTTP " + r.status);
      return r.json();
    };
    try {
      const s = await j(
        LOJA + "/api/storesearch/?cc=us&l=en&term=" + encodeURIComponent(nome.replace(/[:\-–]/g, " ")),
      );
      const it = (s.items || []).find(x => norm(x.name) === k);
      let cat = null,
        gen = null;
      if (it) {
        const d = (
          await j(`${LOJA}/api/appdetails?appids=${it.id}&filters=basic,categories,genres&cc=us&l=en`)
        )[it.id];
        if (d?.success) {
          cat = (d.data.categories || []).map(x => x.id);
          gen = (d.data.genres || []).map(x => +x.id);
        }
      }
      c[k] = { quando: Date.now(), cat, gen };
      grava(f, c);
    } catch (e) {
      if (/HTTP 4(03|29)|fetch failed/.test(e.message)) break; // recusou ou sem rede: não insiste
    }
    await new Promise(r => setTimeout(r, 300));
  }
}

/* ---------- decisão ---------- */
const DISPUTA = /Fighting|Sports|Racing|Party|Puzzle/;
// Jogo na base. Sem o nome exato, tira até 3 palavras do fim ("Gran Turismo 4 Spec II v1.10"), sobrando ao menos 2.
function acha(base, j) {
  const a = base?.jogos[j.sis + ":" + norm(j.nome)];
  if (a) return { a };
  const p = j.nome
    .replace(/[([][^)\]]*[)\]]/g, " ")
    .trim()
    .split(/\s+/);
  for (let n = p.length - 1; n >= Math.max(2, p.length - 3); n--) {
    const nome = p.slice(0, n).join(" "),
      b = base?.jogos[j.sis + ":" + norm(nome)];
    if (b) return { a: b, parecido: nome };
  }
  return {};
}
function decide(base, lj, j) {
  // {local, motivo} ou null
  if (j.sis === null) {
    const c = lj?.[norm(j.nome)]?.cat;
    if (!c) return null;
    return {
      local:
        c.includes(37) || (c.includes(24) && !c.includes(39)) ? "versus" : c.includes(39) ? "coop" : "nao",
    };
  }
  if (!base) return null;
  if (j.sis === "arcade") {
    const a = base.arc[j.rom];
    if (a) {
      const [m, g] = a;
      if (m === "1P") return { local: "solo" };
      if (/^Fighter \/ Versus/.test(g) || (/^Sports/.test(g) && /sim|alt/.test(m)))
        return { local: "versus" };
      if (/alt/.test(m)) return { local: "reveza" };
      if (!/sim/.test(m)) return { local: "duvida", motivo: "A base não diz quantos jogam." };
      if (/^(Puzzle|Fighter \/ 3D)/.test(g)) return { local: "versus" };
      if (/Driving|Racing/i.test(g))
        return { local: "duvida", motivo: "Corrida de 2, mas pode exigir duas máquinas." };
      // dois ao mesmo tempo: a lista de arcades não diz se é junto ou contra; a base geral às vezes diz
      const b = base.jogos["arcade:" + norm(j.nome)];
      if (
        b &&
        b[0] >= 2 &&
        !b[1] &&
        (/Fighting|Sports|Racing|Puzzle/.test(b[2]) || b[3] & 1) &&
        !/Beat/.test(b[2])
      )
        return { local: "versus" };
      if (/^Maze/.test(g))
        return { local: "duvida", motivo: "Dois jogam juntos, mas a base não diz se há versus." };
      return { local: "coop" };
    }
  }
  const { a, parecido } = acha(base, j);
  if (!a) return null;
  if (parecido) return { local: "duvida", motivo: `Achei só um nome parecido: "${parecido}".` };
  const [max, coop, g, h] = a;
  if (max === 1) return { local: "solo" };
  if (max >= 2 && (DISPUTA.test(g) || (h && !coop))) return { local: "versus" };
  if (max >= 2 && coop)
    return h & 1 || max >= 3
      ? { local: "duvida", motivo: "Tem coop e pode ter versus também." }
      : { local: "coop" };
  if (max >= 2)
    return {
      local: "duvida",
      motivo: `Aceita ${max} jogadores, mas a base não diz se é um contra o outro.`,
    };
  return { local: "duvida", motivo: "A base não diz quantos jogam." };
}
// O que a base diz e ajuda a escrever a regra: máximo de jogadores e se tem tela dividida.
function dados(base, j) {
  const { a } = j.sis ? acha(base, j) : {};
  return a ? { max: a[0] || undefined, tela2: !!(a[3] & 2) } : {};
}
function genero(base, j) {
  // para os filtros
  if (j.sis === null) return null;
  const a = j.sis === "arcade" && base?.arc[j.rom],
    g = a ? a[1] : acha(base, j).a?.[2];
  if (!g) return null;
  if (a && /^Platform/.test(g)) return "acao";
  return /Fighting|Fighter \/ (Versus|Compil)/.test(g)
    ? "luta"
    : /Racing|Driving/.test(g)
      ? "corrida"
      : /Sports/.test(g)
        ? "esporte"
        : /Puzzle/.test(g)
          ? "puzzle"
          : /Party|Music|Board|Quiz/.test(g)
            ? "festa"
            : /Shooter/.test(g) && (a || !/Adventure|Platform|Stealth|Role/.test(g))
              ? "tiro"
              : /Role|Strategy|Simul/.test(g)
                ? "rpg"
                : /Action|Platform|Adventure|Beat|Fighter|Maze|Stealth|Horror|Shooter/.test(g)
                  ? "acao"
                  : null;
}
const GEN_STEAM = {
  1: "acao",
  25: "acao",
  2: "rpg",
  3: "rpg",
  28: "rpg",
  9: "corrida",
  18: "esporte",
  4: "festa",
};
module.exports = { dados, genero, GEN_STEAM, decide, indice, norm, baixaBase, loja, VERSAO };
if (process.parentPort)
  process.parentPort.on("message", async ({ data: { para, dir, nomes, base } }) => {
    if (para) return (parado = true);
    const diz = m => process.parentPort.postMessage(m);
    let erro = null;
    try {
      fs.mkdirSync(dir, { recursive: true });
      if (base) await baixaBase(dir, diz);
      if (nomes.length) await loja(dir, nomes);
    } catch (e) {
      erro = e.message;
    }
    diz({ fase: "fim", erro });
    setTimeout(() => process.exit(0), 200);
  });
