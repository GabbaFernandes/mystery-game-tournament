// Procura e baixa a versão nova. Usa a internet, por isso roda em processo separado, como o internet.js.
// Envia só o pedido da lista de versões ao GitHub: nada sobre a pessoa, os jogos ou o torneio.
const fs = require("fs"),
  { createHash } = require("crypto"),
  { Transform, Readable } = require("stream"),
  { pipeline } = require("stream/promises");
const REPO = "GabbaFernandes/mystery-game-tournament";
const LISTA = process.env.MGT_ATUALIZA || `https://api.github.com/repos/${REPO}/releases?per_page=20`;
// só aceita arquivo publicado no próprio repositório
const ORIGEM = process.env.MGT_ATUALIZA
  ? new URL(LISTA).origin + "/"
  : `https://github.com/${REPO}/releases/download/`;
const PARADO = +process.env.MGT_PARADO || 30000; // sem chegar nada por este tempo, desiste

const partes = v => (/^v?(\d+)\.(\d+)\.(\d+)$/.exec(v) || []).slice(1).map(Number);
// a é mais nova que b? Comparação por número: 0.10.0 vem depois de 0.9.0.
function maisNova(a, b) {
  const x = partes(a),
    y = partes(b);
  if (!x.length || !y.length) return false;
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}
// Os itens de "Novidades" do texto do lançamento. Cada idioma tem o título dele; sem o dele, vale o inglês e, por fim, o
// português, que as versões até a 0.6.0 procuram.
const lista = (t, titulo) =>
  new RegExp(`\\*\\*${titulo}\\*\\*\\s*\\n([\\s\\S]*?)(?:\\n\\s*\\n|$)`).exec(
    String(t || "")
      .replace(/\r/g, "")
      .replace(/’/g, "'"),
  )?.[1];
const novidades = (t, titulo = "Novidades") =>
  (lista(t, titulo) || lista(t, "What's new") || lista(t, "Novidades") || "")
    .split("\n")
    .filter(l => /^[-*] /.test(l))
    .map(l => l.slice(2).trim().slice(0, 200))
    .slice(0, 6);
// A versão mais nova que serve para este PC, ou null. Versões de teste só valem para quem está antes da 1.0.
function escolhe(lista, atual, arquivo, origem = ORIGEM, titulo) {
  let melhor = null;
  for (const l of Array.isArray(lista) ? lista : []) {
    if (l?.draft || (l?.prerelease && partes(atual)[0] > 0)) continue;
    if (!maisNova(l?.tag_name, melhor?.versao || atual)) continue;
    const a = (l.assets || []).find(x => x.name === arquivo && x.state === "uploaded"),
      sha = /^sha256:([0-9a-f]{64})$/.exec(a?.digest || "")?.[1];
    // sem o código de conferência não dá para saber se o arquivo chegou inteiro
    if (!sha || !(a.size > 0) || !String(a.browser_download_url).startsWith(origem)) continue;
    melhor = {
      versao: l.tag_name.replace(/^v/, ""),
      url: a.browser_download_url,
      tamanho: a.size,
      sha,
      novidades: novidades(l.body, titulo),
    };
  }
  return melhor;
}
async function procura(atual, arquivo, titulo) {
  const r = await fetch(LISTA, {
    headers: { accept: "application/vnd.github+json", "user-agent": "mystery-game-tournament" },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error("HTTP " + r.status);
  return escolhe(await r.json(), atual, arquivo, ORIGEM, titulo);
}
// Baixa em destino e confere. Se algo der errado, não sobra arquivo.
async function baixa({ url, tamanho, sha }, destino, diz) {
  const para = new AbortController();
  let relogio;
  const chegou = () => {
    clearTimeout(relogio);
    relogio = setTimeout(() => para.abort(Error("timeout: a internet parou")), PARADO);
  };
  try {
    chegou();
    const r = await fetch(url, { signal: para.signal });
    if (!r.ok) throw Error("HTTP " + r.status);
    const conta = createHash("sha256");
    let n = 0,
      u = -1;
    await pipeline(
      Readable.fromWeb(r.body),
      new Transform({
        transform(c, _, k) {
          chegou();
          conta.update(c);
          n += c.length;
          if (n > tamanho) return k(Error("arquivo diferente do publicado"));
          const p = Math.floor((n / tamanho) * 100);
          if (p !== u) diz({ fase: "baixando", p: (u = p) });
          k(null, c);
        },
      }),
      fs.createWriteStream(destino, { flush: true }), // no disco de verdade antes de trocar
      { signal: para.signal },
    );
    if (n !== tamanho || conta.digest("hex") !== sha) throw Error("arquivo diferente do publicado");
  } catch (e) {
    fs.rmSync(destino, { force: true });
    throw para.signal.aborted ? para.signal.reason : e;
  } finally {
    clearTimeout(relogio);
  }
}
module.exports = { maisNova, escolhe, novidades, baixa };

if (process.parentPort)
  process.parentPort.once("message", async ({ data: d }) => {
    const diz = m => process.parentPort.postMessage(m);
    try {
      if (d.baixar) {
        await baixa(d.baixar, d.destino, diz);
        diz({ fase: "fim" });
      } else diz({ fase: "fim", nova: await procura(d.atual, d.arquivo, d.titulo) });
    } catch (e) {
      diz({ fase: "fim", erro: [e.message, e.cause?.code].filter(Boolean).join(" ") });
    }
    setTimeout(() => process.exit(0), 200);
  });
