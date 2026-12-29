// Monta uma Steam de mentira, com jogos inventados, para os testes não dependerem da biblioteca de ninguém.
// Uso: node biblioteca.js <pasta HOME> <pasta de dados do app> [vazio]   ("vazio" = primeira execução, sem base baixada)
const fs = require("fs"),
  path = require("path"),
  zlib = require("zlib");
const { norm, VERSAO } = require("../../src/principal/internet.js");

const G = {
  luta: "Fighting",
  puzzle: "Puzzle",
  corrida: "Racing",
  esporte: "Sports",
  tiro: "Shooter",
  festa: "Party",
  acao: "Action",
};
// [id, nome, sistema, gênero, jogadores, coop, pistas]. Pistas: 1 = o texto fala em versus, 2 = tela dividida
const jogos = [];
const poe = (id, nome, sis, gen, max = 2, coop = 0, h = 1) =>
  jogos.push({ id, nome, sis, gen, max, coop, h });
for (let i = 1; i <= 15; i++) poe("luta" + i, "Punho Lendário " + i, i <= 6 ? "fbneo" : "ps2", "luta");
for (let i = 1; i <= 5; i++) poe("puzzle" + i, "Blocos Malucos " + i, "snes", "puzzle");
poe("kart", "Kart dos Bichos", "n64", "corrida", 4, 0, 3);
for (let i = 2; i <= 8; i++) poe("corrida" + i, "Pista Quente " + i, "psx", "corrida");
poe("disco", "Disco Voador", "fbneo", "esporte");
for (let i = 2; i <= 8; i++) poe("esporte" + i, "Bola na Rede " + i, "megadrive", "esporte");
for (let i = 1; i <= 5; i++) poe("tiro" + i, "Arena Laser " + i, "xbox", "tiro", 4);
for (let i = 1; i <= 3; i++) poe("festa" + i, "Festa no Quintal " + i, "gc", "festa", 4);
for (let i = 1; i <= 5; i++) poe("acao" + i, "Duelo de Robôs " + i, "saturn", "acao");
const versus = jogos.length;
poe("solo1", "Punho Solitário", "ps2", "luta", 1, 0, 0);
poe("coop1", "Dupla Imbatível", "snes", "acao", 2, 1, 0);
for (let i = 1; i <= 4; i++) poe("duvida" + i, "Será que Tem " + i, "nes", "acao", 2, 0, 0);
for (const n of ["Atalho de PC Um", "Atalho de PC Dois", "Atalho <b>Três</b>"]) poe("pc", n, null, "outro");
const FISICOS = [
  ["dama", "Dama", "acao", "♟️"],
  ["torre", "Torre de Blocos", "festa", "🧱"],
  ["bafo", "Bafo", "festa", "🃏"],
  ["braco", "Queda de Braço", "acao", "💪"],
  ["dardo", "Dardos", "festa", "🎯"],
];

// Pacote opcional daquele PC: só alguns jogos, para os testes terem ids conhecidos
const SEIS = "Socos: X □, Y △ e L1. Chutes: A ✕, B ○ e R1. Do fraco ao forte.";
const pacote = {
  jogos: [
    ...FISICOS.map(([id, nome, genero, emoji]) => ({
      id,
      nome,
      fisico: true,
      emoji,
      cor: "#6c5ce7",
      genero,
      regras: ["Melhor de 3 rodadas."],
    })),
    ...["luta1", "luta2", "luta3", "puzzle1", "kart", "disco", "festa1", "tiro1", "acao1"].map(id => {
      const j = jogos.find(x => x.id === id),
        o = { id, nome: j.nome, sistema: j.sis === "fbneo" ? "arcade" : j.sis, genero: j.gen };
      if (id !== "luta3") o.regras = ["Regra própria de " + j.nome + ".", "Quem ganhar 2 rounds vence."];
      if (id === "luta1")
        Object.assign(o, { dica: "A seleção tem cronômetro: decidam rápido!", botoes: { fbneo: SEIS } });
      return o;
    }),
  ],
  correcoes: [],
};

/* ---------- formatos da Steam ---------- */
const z = s => Buffer.concat([Buffer.from(s, "utf8"), Buffer.from([0])]);
const texto = (k, v) => Buffer.concat([Buffer.from([1]), z(k), z(v)]);
const num = (k, v) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0);
  return Buffer.concat([Buffer.from([2]), z(k), b]);
};
const obj = (k, ...p) => Buffer.concat([Buffer.from([0]), z(k), ...p, Buffer.from([8])]);
const appid = i => (0x90000000 + i * 7919) >>> 0;
const rom = j => j.id + (j.sis === "fbneo" ? ".zip" : ".chd");
function atalhos(lista = jogos) {
  return Buffer.concat([
    obj(
      "shortcuts",
      ...lista.map((j, i) =>
        obj(
          String(i),
          num("appid", appid(i)),
          texto("AppName", j.nome),
          texto("Exe", j.sis ? '"/usr/bin/flatpak"' : '"/opt/jogo/abre"'),
          texto(
            "LaunchOptions",
            j.sis
              ? `run org.libretro.RetroArch -L ${j.sis === "fbneo" ? "fbneo" : "outro"}_libretro.so "/emu/roms/${j.sis}/${j.sis === "fbneo" ? rom(j) : j.nome + ".chd"}"`
              : "",
          ),
          num("IsHidden", 0),
        ),
      ),
    ),
    Buffer.from([8]),
  ]);
}
const grava = (f, c) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c);
};
function monta(home, dados, vazio) {
  const st = path.join(home, ".local/share/Steam"),
    cfg = path.join(st, "userdata/1/config");
  grava(path.join(cfg, "shortcuts.vdf"), atalhos());
  const icone = fs.readFileSync(path.join(__dirname, "../../src/tela/icon.png"));
  jogos.forEach((j, i) => i % 3 && grava(path.join(cfg, "grid", appid(i) + "p.png"), icone));
  grava(
    path.join(st, "steamapps/appmanifest_501.acf"),
    '"AppState"\n{\n "appid" "501"\n "name" "Jogo da Loja"\n "StateFlags" "4"\n}\n',
  );
  grava(
    path.join(st, "steamapps/appmanifest_502.acf"),
    '"AppState"\n{\n "appid" "502"\n "name" "Baixando Ainda"\n "StateFlags" "1026"\n}\n',
  );
  fs.mkdirSync(dados, { recursive: true });
  if (vazio) return;
  const b = { versao: VERSAO, quando: Date.now(), jogos: {}, arc: {} };
  for (const j of jogos)
    if (j.sis === "fbneo") b.arc[j.id] = ["2P sim", j.gen === "luta" ? "Fighter / Versus" : "Sports / Misc."];
    else if (j.sis) b.jogos[j.sis + ":" + norm(j.nome)] = [j.max, j.coop, G[j.gen], j.h];
  grava(path.join(dados, "info/base.json"), JSON.stringify(b));
  grava(path.join(dados, "pacote.json"), JSON.stringify(pacote));
}

// Uma segunda Steam, enorme, para somar à de cima pelo config.json: metade atalhos (todos com versus), metade da loja.
function montaGrande(st, dados, n) {
  const cfg = path.join(st, "userdata/1/config"),
    icone = fs.readFileSync(path.join(__dirname, "../../src/tela/icon.png")),
    l = Array.from({ length: n / 2 }, (_, i) => ({ id: "g" + i, nome: "Duelo Sem Fim " + i, sis: "ps2" }));
  // os ids não podem repetir os da outra Steam
  grava(path.join(cfg, "shortcuts.vdf"), atalhos([...jogos, ...l]));
  fs.mkdirSync(path.join(cfg, "grid"));
  l.forEach((_, i) => fs.writeFileSync(path.join(cfg, "grid", appid(jogos.length + i) + "p.png"), icone));
  fs.mkdirSync(path.join(st, "steamapps"));
  for (let i = 0; i < n / 2; i++)
    fs.writeFileSync(
      path.join(st, `steamapps/appmanifest_${100000 + i}.acf`),
      `"AppState"\n{\n "appid" "${100000 + i}"\n "name" "Loja ${i}"\n "StateFlags" "4"\n}\n`,
    );
  const f = path.join(dados, "info/base.json"),
    b = JSON.parse(fs.readFileSync(f));
  for (const j of l) b.jogos["ps2:" + norm(j.nome)] = [2, 0, G.luta, 1];
  grava(f, JSON.stringify(b));
  grava(path.join(dados, "config.json"), JSON.stringify({ pastas: [st] }));
}

/* ---------- base pública de mentira, no mesmo formato da verdadeira ---------- */
function zip(arqs) {
  const ls = [],
    cs = [];
  let p = 0;
  for (const [nome, s] of Object.entries(arqs)) {
    const n = Buffer.from(nome),
      d = zlib.deflateRawSync(Buffer.from(s)),
      h = Buffer.alloc(30),
      c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(8, 8);
    h.writeUInt32LE(d.length, 18);
    h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(d.length, 20);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(p, 42);
    ls.push(h, n, d);
    cs.push(c, n);
    p += 30 + n.length + d.length;
  }
  const c = Buffer.concat(cs),
    f = Buffer.alloc(22);
  f.writeUInt32LE(0x06054b50, 0);
  f.writeUInt32LE(c.length, 12);
  f.writeUInt32LE(p, 16);
  return Buffer.concat([...ls, c, f]);
}
function baseZip() {
  const PL = {
    ps2: "Sony Playstation 2",
    snes: "Super Nintendo Entertainment System",
    n64: "Nintendo 64",
    psx: "Sony Playstation",
    megadrive: "Sega Genesis",
    xbox: "Microsoft Xbox",
    gc: "Nintendo GameCube",
    saturn: "Sega Saturn",
    nes: "Nintendo Entertainment System",
  };
  let id = 1;
  const jogo = (n, p, max, coop, g, ov) =>
    `<Game><Name>${n}</Name><MaxPlayers>${max}</MaxPlayers><Cooperative>${!!coop}</Cooperative><Overview>${ov}</Overview><DatabaseID>${id++}</DatabaseID><Platform>${p}</Platform><Genres>${g}</Genres></Game>`;
  let m = "<LaunchBox>",
    a = "<LaunchBox>";
  for (const j of jogos)
    if (PL[j.sis])
      m += jogo(
        j.nome,
        PL[j.sis],
        j.max,
        j.coop,
        G[j.gen],
        (j.h & 1 ? "Has a versus mode." : "A game.") + (j.h & 2 ? " Split-screen." : ""),
      );
  for (let i = 0; i < 5100; i++) {
    m += jogo("Enchimento " + i, "Sega Genesis", 1, 0, "Action", "x &amp; y");
    a += `<MameFile><FileName>ench${i}</FileName><PlayMode>1P</PlayMode><Genre>Maze</Genre></MameFile>`;
  }
  for (const j of jogos)
    if (j.sis === "fbneo")
      a += `<MameFile><FileName>${j.id}</FileName><PlayMode>2P sim</PlayMode><Genre>${j.gen === "luta" ? "Fighter / Versus" : "Sports / Misc."}</Genre></MameFile>`;
  return zip({ "Metadata.xml": m + "</LaunchBox>", "Mame.xml": a + "</LaunchBox>" });
}
module.exports = {
  monta,
  montaGrande,
  baseZip,
  zip,
  atalhos,
  jogos,
  versus,
  fisicos: FISICOS.length,
  pacote,
};
if (require.main === module) monta(process.argv[2], process.argv[3], process.argv[4] === "vazio");
