// Gravação segura. Tudo que é da pessoa (torneio, biblioteca, configurações) passa por aqui.
const fs = require("fs");
const le = f => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch {
    return null;
  }
};
// Escreve ao lado e só depois troca: disco cheio ou desligar no meio nunca estraga o arquivo que já existe.
// copia = guarda a versão anterior em .bak. Lança erro se não gravou tudo.
function grava(f, texto, copia = false) {
  const t = f + ".tmp";
  try {
    const fd = fs.openSync(t, "w");
    try {
      fs.writeFileSync(fd, texto); // repete até escrever tudo; o writeSync pode gravar só um pedaço sem avisar
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
  } catch (e) {
    try {
      fs.rmSync(t, { force: true }); // devolve o espaço
    } catch {}
    throw e;
  }
  if (copia && fs.existsSync(f)) fs.renameSync(f, f + ".bak");
  fs.renameSync(t, f);
}
// Lê o arquivo ou a cópia mais nova que ainda presta: {dados, situacao}.
// situacao: "ok", "novo" (nunca existiu), "copia" (recuperou) ou "perdido". O estragado é guardado, nunca apagado.
function recupera(f) {
  const existia = fs.existsSync(f);
  const dados = le(f);
  if (dados) return { dados, situacao: "ok" };
  if (existia)
    try {
      fs.renameSync(
        f,
        f.replace(/\.json$/, "") + "-estragado-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json",
      );
    } catch {}
  for (const c of [f + ".tmp", f + ".bak"]) {
    const d = le(c);
    if (d) return { dados: d, situacao: "copia" };
  }
  return { dados: null, situacao: existia || fs.existsSync(f + ".bak") ? "perdido" : "novo" };
}
module.exports = { le, grava, recupera };
