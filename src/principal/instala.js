// Põe a versão nova no lugar da que está aberta. Só o AppImage e o instalador de Windows sabem se atualizar:
// a pasta do código e o zip não têm para onde.
const { app, utilityProcess } = require("electron");
const fs = require("fs"),
  path = require("path"),
  { spawn } = require("child_process");
const diag = require("./diagnostico.js"),
  { TX } = require("./idioma.js");
const TESTE = !!process.env.MGT_ATUALIZA && !app.isPackaged;
const VERSAO = require("../../package.json").version;

// Outro programa em AppImage (um terminal, por exemplo) deixa APPIMAGE no ambiente do que ele abre. Trocar aquele arquivo
// seria um desastre: só vale se este programa estiver mesmo rodando de dentro dele.
function appImage() {
  const f = process.env.APPIMAGE,
    dentro = process.env.APPDIR;
  if (process.platform !== "linux" || !f) return null;
  if (!TESTE && !(app.isPackaged && dentro && process.execPath.startsWith(dentro + path.sep))) return null;
  try {
    return fs.realpathSync(f); // se for um atalho para o arquivo, troca o arquivo e não o atalho
  } catch {
    return null;
  }
}
const IMAGEM = appImage(),
  WINDOWS = process.platform === "win32" && diag.instalado() === "instalador de Windows",
  ARQUIVO = IMAGEM ? "Mystery-Game-Tournament.AppImage" : "Mystery-Game-Tournament-Instalador.exe",
  // ao lado do AppImage, porque trocar um arquivo de uma vez só funciona dentro do mesmo disco
  NOVO = IMAGEM
    ? IMAGEM + ".novo"
    : path.join(app.getPath("temp"), "mystery-game-tournament-atualizacao", ARQUIVO);
// Fecha o que herdou deste app: aberto, seguraria o AppImage velho no disco. Nem todo sh fecha número com dois dígitos,
// por isso tenta antes em separado. Depois espera este app fechar, porque só um abre por vez.
const REABRE = `for f in /proc/$$/fd/*; do f=\${f##*/}
  [ "$f" -gt 2 ] && (eval "exec $f>&-") 2>/dev/null && eval "exec $f>&-"
done
p=$1; shift; n=0
while kill -0 "$p" 2>/dev/null && [ $n -lt 100 ]; do sleep 0.2; n=$((n+1)); done
exec "$@"`;
const pode = !!IMAGEM || WINDOWS || TESTE;

let nova = null, // a última encontrada
  baixando = null,
  pronta = false;
// O que uma atualização interrompida ou já feita deixou.
function limpa() {
  if (!pode) return;
  try {
    if (IMAGEM) fs.rmSync(NOVO, { force: true });
    else fs.rmSync(path.dirname(NOVO), { recursive: true, force: true });
  } catch {} // o instalador ainda pode estar aberto: fica para a próxima
}
function processo(pedido, diz) {
  const p = utilityProcess.fork(path.join(__dirname, "atualiza.js"));
  const fim = new Promise(ok => {
    p.on("message", m => (m.fase === "fim" ? ok(m) : diz?.(m)));
    p.on("exit", () => ok({ erro: "cancelado" }));
  });
  p.postMessage(pedido);
  return { p, fim };
}
let procurando = null;
// {nova} (null = já é a última) ou {erro}. Dois pedidos ao mesmo tempo viram um.
function procura() {
  if (!pode) return Promise.resolve({ erro: "copia" });
  return (procurando ??= processo({ atual: VERSAO, arquivo: ARQUIVO, titulo: TX.versao.novidades }).fim.then(
    r => {
      procurando = null;
      if (r.erro) diag.anota("versão nova: não deu para procurar, " + r.erro);
      else nova = r.nova;
      return r.erro ? { erro: r.erro } : { nova: r.nova };
    },
  ));
}
async function baixa(diz) {
  if (!nova || baixando) return { erro: "cancelado" };
  pronta = false;
  try {
    fs.mkdirSync(path.dirname(NOVO), { recursive: true });
    fs.closeSync(fs.openSync(NOVO, "w")); // dá para escrever ali? Melhor saber antes de baixar 100 MB
  } catch (e) {
    return { erro: e.message };
  }
  const eu = (baixando = processo({ baixar: nova, destino: NOVO }, diz));
  const r = await eu.fim;
  if (baixando === eu) baixando = null;
  pronta = !r.erro;
  if (r.erro) {
    limpa();
    diag.anota("versão nova: não baixou, " + r.erro);
  }
  return { erro: r.erro };
}
const cancela = () => baixando?.p.kill();
// Troca e reabre. O torneio já está salvo: a tela grava a cada mudança.
async function instala() {
  if (!pronta) return { erro: "cancelado" };
  try {
    if (IMAGEM) {
      fs.chmodSync(NOVO, fs.statSync(IMAGEM).mode | 0o100);
      fs.renameSync(NOVO, IMAGEM);
      pronta = false;
      const env = { ...process.env };
      for (const k of ["APPIMAGE", "APPDIR", "ARGV0", "OWD"]) delete env[k];
      // continua filho da Steam, então ela não acha que o jogo acabou
      await solta(
        "/bin/sh",
        ["-c", REABRE, "sh", String(process.pid), IMAGEM, ...(TESTE ? [] : process.argv.slice(1))],
        { env, cwd: path.dirname(IMAGEM) },
      );
    } else if (WINDOWS) await solta(NOVO, ["--updated", "/S", "--force-run"], {});
  } catch (e) {
    diag.anota("versão nova: não instalou, " + e.message);
    return { erro: e.message };
  }
  setTimeout(() => app.quit(), 100);
  return {};
}
function solta(cmd, args, op) {
  const c = spawn(cmd, args, { ...op, detached: true, stdio: "ignore" });
  return new Promise((ok, no) => {
    c.once("spawn", () => ok(c.unref()));
    c.once("error", no);
  });
}
module.exports = { pode, limpa, procura, baixa, cancela, instala };
