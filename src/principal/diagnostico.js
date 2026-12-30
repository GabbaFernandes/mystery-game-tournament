// Arquivo de diagnóstico: ajuda a entender um defeito sem dizer de quem é o PC. Só existe se a pessoa mandar gravar,
// e fica no PC: quem envia, se quiser, é ela. Nunca entram nomes de jogadores ou de jogos, nem caminhos de pastas.
const fs = require("fs"),
  os = require("os"),
  path = require("path");
const MAX = 40,
  inicio = Date.now(),
  notas = []; // o que aconteceu desde que o app abriu, do mais velho ao mais novo
const escapa = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Tira do texto pastas, o usuário, o nome do PC e os nomes que a tela conhece.
function limpa(t, nomes = []) {
  let s = String(t)
    .replace(/file:\/\/\S*?\/src\//g, "src/")
    .replace(/(?:[a-z]:)?[\\/][^\s'":]*?[\\/](src[\\/])/gi, "$1")
    .replace(/(?:\b[a-z]:[\\/]|(?<![\w.])\/)(?!\/)[^'"\n]*?(?=['"\n]|$|:\d|, )/gi, "‹pasta›");
  const tira = [os.homedir(), os.userInfo().username, os.hostname(), ...nomes]
    .filter(x => typeof x === "string" && x.trim().length > 1)
    .sort((a, b) => b.length - a.length);
  for (let i = 0; i < tira.length; i += 500)
    s = s.replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}])(?:${tira
          .slice(i, i + 500)
          .map(escapa)
          .join("|")})(?![\\p{L}\\p{N}])`,
        "giu",
      ),
      "‹nome›",
    );
  return s;
}
function anota(oque) {
  const s = Math.round((Date.now() - inicio) / 1000);
  notas.push(`${Math.floor(s / 60)}min${String(s % 60).padStart(2, "0")}s  ${String(oque).slice(0, 400)}`);
  if (notas.length > MAX) notas.shift();
}
const original = console.error;
console.error = (...a) => {
  anota("erro: " + a.map(x => x?.stack || x).join(" "));
  original(...a);
};
process.on("uncaughtExceptionMonitor", e => anota("erro: " + e.stack));

function sistema() {
  if (process.platform !== "linux") return `${os.version()} (${os.release()})`;
  try {
    return (
      /^PRETTY_NAME="?([^"\n]*)/m.exec(fs.readFileSync("/etc/os-release", "utf8"))[1] +
      `, kernel ${os.release()}`
    );
  } catch {
    return "Linux " + os.release();
  }
}
const instalado = () =>
  process.env.APPIMAGE
    ? "AppImage"
    : !require("electron").app.isPackaged
      ? "pasta do código"
      : fs.existsSync(path.join(process.execPath, "..", "Uninstall Mystery Game Tournament.exe"))
        ? "instalador de Windows"
        : "pasta sem instalar";
// linhas = o que a tela sabe, [título, valor]; nomes = o que não pode aparecer.
function relatorio({ linhas = [], nomes = [] } = {}) {
  const tudo = [
    ["Versão", require("../../package.json").version],
    ["Instalado por", instalado()],
    ["Sistema", sistema()],
    ["Processador e memória", `${os.cpus()[0]?.model.trim()}, ${Math.round(os.totalmem() / 2 ** 30)} GB`],
    ["Electron", process.versions.electron],
    ...linhas,
  ];
  return [
    "Mystery Game Tournament: diagnóstico",
    "Sem nomes de jogadores, de jogos nem de pastas. Leia antes de mandar para alguém.",
    "",
    ...tudo.map(([k, v]) => `${k}: ${v}`),
    "",
    "O que aconteceu desde que o app abriu:",
    ...(notas.length ? notas.map(x => "  " + limpa(x, nomes)) : ["  nada fora do normal"]),
    "",
  ].join("\n");
}
module.exports = { anota, limpa, relatorio, instalado };
