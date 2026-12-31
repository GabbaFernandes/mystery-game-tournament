// Os testes de tela no Windows. Uso: node testes/windows.js [nome ...]   (sem nome = todos, menos os de controle)
// Faz o papel do rodar.sh, mas abre janelas de verdade e muda o registro: a Steam de mentira vira a dona de steam://.
// Por isso só roda em um PC sem Steam, como o do GitHub. No fim, tira do registro o que pôs.
const { execFileSync, spawn } = require("child_process"),
  fs = require("fs"),
  os = require("os"),
  path = require("path");
if (process.platform !== "win32") {
  console.log("Só para Windows. Aqui, use testes/rodar.sh.");
  process.exit(1);
}
const RAIZ = path.join(__dirname, ".."),
  ELECTRON = path.join(RAIZ, "node_modules/electron/dist/electron.exe"),
  STEAM = "HKCU\\Software\\Valve\\Steam",
  LINK = "HKCU\\Software\\Classes\\steam";
const reg = (...a) => execFileSync("reg", a, { stdio: "pipe" });
const existe = (...a) => {
  try {
    reg("query", ...a);
    return true;
  } catch {
    return false;
  }
};
if (existe(STEAM, "/v", "SteamPath") || existe("HKCR\\steam")) {
  console.log("Há uma Steam neste PC: estes testes mexeriam nela. Nada foi feito.");
  process.exit(1);
}
if (!fs.existsSync(ELECTRON))
  execFileSync("node", ["node_modules/electron/install.js"], { cwd: RAIZ, stdio: "inherit" });

const SAIDA = process.env.MGT_FOTOS || fs.mkdtempSync(path.join(os.tmpdir(), "mgt-testes-"));
fs.mkdirSync(SAIDA, { recursive: true });
console.log("Fotos e registros: " + SAIDA);
// uma Steam só, para todos: o app nunca escreve nela
const CASA = fs.mkdtempSync(path.join(os.tmpdir(), "mgt-casa-")),
  { monta } = require("./apoio/biblioteca.js");
monta(CASA, path.join(CASA, "sobra"));

function um(n) {
  const d = path.join(SAIDA, n),
    dados = path.join(CASA, "dados-" + n),
    t0 = Date.now();
  fs.mkdirSync(path.join(d, "pacotes"), { recursive: true });
  monta(path.join(CASA, "casa-" + n), dados, n.includes("primeira"));
  const env = {
    ...process.env,
    MGT_DADOS: dados,
    MGT_PACOTES: path.join(d, "pacotes"),
    MGT_SAIDA: d,
    MGT_IDIOMA: "pt-BR",
  };
  return new Promise(ok => {
    const p = spawn(ELECTRON, [path.join(__dirname, "app", n + ".js")], { cwd: RAIZ, env });
    let s = "";
    for (const c of [p.stdout, p.stderr]) c.setEncoding("utf8").on("data", x => (s += x));
    const lento = setTimeout(() => {
      s += "\nERRO passou de 200 s\n";
      try {
        execFileSync("taskkill", ["/pid", String(p.pid), "/t", "/f"], { stdio: "ignore" });
      } catch {}
    }, 200000); // o PC do GitHub leva até 85 s nos mais longos
    p.on("error", e => (s += "\nERRO " + e.message + "\n"));
    p.on("close", () => {
      clearTimeout(lento);
      fs.writeFileSync(path.join(d, "tudo.txt"), s);
      const passou = /^\d+ passaram, 0 falharam/m.test(s) && !/^(ERRO|não alcancei|não aconteceu)/m.test(s);
      const seg = Math.round((Date.now() - t0) / 1000);
      if (passou) console.log(`✔ ${n} (${seg}s): ${/^\d+ passaram.*/m.exec(s)[0]}`);
      else {
        const l = s.split(/\r?\n/).filter(x => /^(ERRO|não a|  ✗|\d+ passaram|console:)/.test(x));
        console.log(
          `✗ ${n} (${seg}s)\n` +
            (l.length ? l : s.split("\n").slice(-12))
              .slice(0, 14)
              .map(x => "    " + x.slice(0, 300))
              .join("\n"),
        );
      }
      ok(passou);
    });
  });
}

(async () => {
  const pedidos = process.argv.slice(2),
    fila = fs
      .readdirSync(path.join(__dirname, "app"))
      .map(f => path.basename(f, ".js"))
      .filter(n => (pedidos.length ? pedidos.includes(n) : !n.startsWith("controle")));
  let falhas = 0;
  try {
    reg(
      "add",
      STEAM,
      "/v",
      "SteamPath",
      "/d",
      path.join(CASA, ".local/share/Steam").replace(/\\/g, "/"),
      "/f",
    );
    reg("add", LINK, "/ve", "/d", "URL:steam", "/f");
    reg("add", LINK, "/v", "URL Protocol", "/d", "", "/f");
    const falsa = path.join(__dirname, "apoio/steam-falsa-windows.js");
    reg("add", LINK + "\\shell\\open\\command", "/ve", "/d", `"${process.execPath}" "${falsa}" "%1"`, "/f");
    // dois por vez: o PC do GitHub é pequeno, e lento demais os testes mentem
    const anda = async () => {
      while (fila.length) if (!(await um(fila.shift()))) falhas++;
    };
    // o jogo aberto é uma marca só no registro: outro teste que abra um jogo apagaria a do demora
    const sozinho = fila.includes("demora") && fila.splice(fila.indexOf("demora"), 1);
    await Promise.all([anda(), anda()]);
    if (sozinho) {
      fila.push(...sozinho);
      await anda();
    }
  } finally {
    for (const k of [STEAM, LINK]) if (existe(k)) reg("delete", k, "/f");
    fs.rmSync(CASA, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log(falhas ? falhas + " com falha." : "Tudo certo.");
  process.exit(falhas ? 1 : 0);
})();
