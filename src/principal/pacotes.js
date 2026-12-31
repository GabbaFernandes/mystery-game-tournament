// Arquivos de regras: ler, conferir e gravar. O arquivo vem de outra pessoa, então nada entra sem passar por confere().
const fs = require("fs"),
  path = require("path");
const TX = require("../textos/pt-BR.js");
const GENEROS = ["luta", "corrida", "esporte", "tiro", "puzzle", "festa", "acao", "rpg", "outro"];
const LOCAL = ["versus", "coop", "solo", "link", "reveza", "duvida"]; // como dois jogam no mesmo PC
const MAX_JOGOS = 5000,
  MAX_BYTES = 5e6;
const CHAVE = /^[a-z0-9*_ -]{1,30}:[\p{L}\p{N}_#() .,'!&-]{1,120}$/iu; // "snes:nomedojogo", "arcade:#rom", "id:x"
const texto = (v, max) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .trim()
        .slice(0, max)
    : "";
// Devolve {nome, jogos} só com campos conhecidos, dentro do tamanho; ou null se não for um pacote.
function confere(p) {
  if (p?.formato !== "mgt-regras" || !Array.isArray(p.jogos)) return null;
  const jogos = [];
  for (const j of p.jogos.slice(0, MAX_JOGOS)) {
    if (!j || typeof j !== "object") continue;
    const o = {};
    for (const [k, max] of [
      ["nome", 50],
      ["dica", 140],
      ["ctl", 140],
      ["modo", 30], // o mesmo jogo em dois modos vira dois jogos na roleta
      ["motivo", 140], // o que falta conferir, quando local é "duvida"
      ["jogo", 50], // só para quem abrir o arquivo saber que jogo é
    ])
      if (texto(j[k], max)) o[k] = texto(j[k], max);
    if (GENEROS.includes(j.genero)) o.genero = j.genero;
    if (LOCAL.includes(j.local) && j.fisico !== true) o.local = j.local;
    if (j.botoes && typeof j.botoes === "object" && !Array.isArray(j.botoes)) {
      const b = Object.entries(j.botoes)
        .slice(0, 6)
        .filter(([k, v]) => /^[a-z0-9_]{1,40}$/i.test(k) && !(k in {}) && texto(v, 140))
        .map(([k, v]) => [k, texto(v, 140)]);
      if (b.length) o.botoes = Object.fromEntries(b);
    }
    if (Array.isArray(j.regras)) {
      const r = j.regras
        .slice(0, 5)
        .map(x => texto(x, 140))
        .filter(Boolean);
      if (r.length) o.regras = r;
    }
    if (j.fisico === true) {
      if (!o.nome) continue;
      o.fisico = true;
      o.emoji =
        /^\p{Extended_Pictographic}[\u200d\ufe0f\p{Extended_Pictographic}\p{Emoji_Modifier}]{0,6}$/u.test(
          j.emoji,
        )
          ? j.emoji
          : "🎲";
      o.cor = /^#[0-9a-f]{6}$/i.test(j.cor) ? j.cor : "#6c5ce7";
    } else {
      o.chaves = (Array.isArray(j.chaves) ? j.chaves : [])
        .slice(0, 8)
        .filter(x => typeof x === "string" && CHAVE.test(x));
      if (!o.chaves.length) continue;
    }
    jogos.push(o);
  }
  if (!jogos.length) return null;
  const r = { nome: texto(p.nome, 30) || TX.pacotes.semNome, jogos };
  if (/^[\w-]{8,40}$/.test(p.id)) r.id = p.id; // de quem é: dois amigos podem usar o mesmo nome de pacote
  return r;
}
// Todos os pacotes válidos nas pastas, do mais novo para o mais velho.
function procura(pastas) {
  const l = [];
  for (const d of pastas) {
    let fs_ = [];
    try {
      fs_ = fs.readdirSync(d).filter(f => /\.json$/i.test(f));
    } catch {}
    for (const f of fs_)
      try {
        const a = path.join(d, f),
          st = fs.statSync(a);
        if (!st.isFile() || st.size > MAX_BYTES) continue;
        const p = confere(JSON.parse(fs.readFileSync(a, "utf8")));
        if (p) l.push({ ...p, arquivo: f, quando: st.mtimeMs });
      } catch {}
  }
  return l.sort((a, b) => b.quando - a.quando).slice(0, 40);
}
// Grava sem passar por cima de outro arquivo: {arquivo, fora}. fora = regras que não puderam ir; arquivo null = não gravou.
function exporta(dir, pacote) {
  const p = confere({ formato: "mgt-regras", ...pacote }),
    fora = pacote.jogos.length - (p?.jogos.length || 0);
  if (!p) return { arquivo: null, fora };
  const nome = p.nome.normalize("NFD").replace(/\p{M}/gu, "");
  const base =
    "regras-" +
    (nome
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "mgt");
  const json = JSON.stringify({ formato: "mgt-regras", versao: 1, ...p }, null, 1);
  return { arquivo: gravaNovo(dir, base, ".json", json), fora };
}
// Grava com um nome livre ("x", "x-2"...). Devolve o caminho, ou null se não deu.
function gravaNovo(dir, base, ext, conteudo) {
  for (let i = 1; i < 100; i++) {
    const f = path.join(dir, base + (i > 1 ? "-" + i : "") + ext);
    try {
      fs.writeFileSync(f, conteudo, { flag: "wx" });
      return f;
    } catch (e) {
      if (e.code === "EEXIST") continue;
      console.error("exportar:", e.message);
      break;
    }
  }
  return null;
}
module.exports = { confere, procura, exporta, gravaNovo };
