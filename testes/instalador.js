// Instala, abre, atualiza por cima e pelo próprio app, e desinstala, com os instaladores de verdade. Confere que o torneio atravessa tudo.
// Uso: node testes/instalador.js <instalador da versão velha> <instalador da nova>
// No Linux, usa uma pasta pessoal de mentira. No Windows, instala de verdade: só roda em um PC sem Steam e sem o app,
// como o do GitHub.
const { execFileSync, spawn } = require("child_process"),
  fs = require("fs"),
  os = require("os"),
  path = require("path");
const WIN = process.platform === "win32",
  [velho, novo] = process.argv.slice(2).map(f => path.resolve(f)),
  RESUMO = require("./apoio/resumo-save.js"),
  { monta } = require("./apoio/biblioteca.js"),
  NOME = "Mystery Game Tournament",
  VERSAO = require("../package.json").version,
  s = require("./apoio/lancamentos.js")(), // no lugar do GitHub: nem este teste usa a internet
  STEAM = "HKCU\\Software\\Valve\\Steam",
  PROGRAMAS = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall";
if (!novo || !fs.existsSync(velho) || !fs.existsSync(novo)) {
  console.log("Uso: node testes/instalador.js <velho> <novo>");
  process.exit(1);
}
const sl = ms => new Promise(r => setTimeout(r, ms));
const reg = (...a) => execFileSync("reg", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const temReg = (...a) => {
  try {
    return reg("query", ...a);
  } catch {
    return "";
  }
};
const T = fs.mkdtempSync(path.join(os.tmpdir(), "mgt-instala-")),
  CASA = path.join(T, "casa"),
  DADOS = WIN ? path.join(process.env.APPDATA, NOME) : path.join(CASA, ".config", NOME),
  PASTA = WIN
    ? path.join(process.env.LOCALAPPDATA, "Programs", "mystery-game-tournament")
    : path.join(CASA, "Apps"),
  PROG = path.join(PASTA, WIN ? NOME + ".exe" : "Mystery-Game-Tournament.AppImage"),
  ATALHOS = WIN
    ? [
        path.join(process.env.APPDATA, "Microsoft/Windows/Start Menu/Programs", NOME + ".lnk"),
        path.join(os.homedir(), "Desktop", NOME + ".lnk"),
      ]
    : [];
if (WIN && (temReg(STEAM, "/v", "SteamPath") || fs.existsSync(DADOS) || fs.existsSync(PASTA))) {
  console.log("Há uma Steam ou o app neste PC: o teste mexeria neles. Nada foi feito.");
  process.exit(1);
}
const FOTOS = process.env.MGT_FOTOS || T;
fs.mkdirSync(FOTOS, { recursive: true });
const ENXERTO = "libpanelw.so.6"; // qualquer biblioteca do sistema que o Electron não use
const falhas = [];
let n = 0;
const ok = (c, t) => {
  if (c) n++;
  else falhas.push(t);
  console.log((c ? "✔ " : "✗ ") + t);
};

// Abre o programa instalado e conversa com a página pela porta de depuração do próprio Electron.
const PORTA = path.join(DADOS, "DevToolsActivePort"); // onde o Electron escreve a porta que escolheu
const pagina = async p =>
  (
    await (await fetch(`http://127.0.0.1:${p || fs.readFileSync(PORTA, "utf8").split("\n")[0]}/json`)).json()
  ).find(x => x.type === "page");
let porta = 9400 + (process.pid % 500);
// fica = depois de usar, o app fecha e volta sozinho; devolve quem espera a volta, em vez de mandar fechar.
async function abre(usa, fica) {
  const p = fica ? 0 : ++porta, // 0 = uma livre: a que acabou de fechar ainda fica presa por um minuto
    args = [`--remote-debugging-port=${p}`, "--remote-allow-origins=*"],
    env = { ...process.env, MGT_ATUALIZA: s.url + "/lista", MGT_IDIOMA: "pt-BR" };
  delete env.LD_PRELOAD;
  if (!WIN)
    Object.assign(env, {
      HOME: CASA,
      XDG_CONFIG_HOME: path.join(CASA, ".config"),
      XDG_CACHE_HOME: path.join(CASA, ".cache"),
    });
  // no Linux, imita a Steam, que põe a sobreposição dela em tudo que abre
  const filho = WIN
    ? spawn(PROG, args, { env })
    : spawn(
        "gamescope",
        [
          "--backend",
          "headless",
          "-W",
          "1280",
          "-H",
          "800",
          "--",
          "env",
          "LD_PRELOAD=" + ENXERTO,
          // o gamescope fecha junto com o primeiro programa; ao atualizar, precisa esperar o segundo
          ...(fica ? ["sh", "-c", '"$@"; sleep 60', "sh"] : []),
          PROG,
          ...args,
        ],
        { env },
      );
  let diz = "";
  for (const s of [filho.stdout, filho.stderr]) s.on("data", x => (diz += x));
  const saiu = new Promise(r => filho.on("exit", r));
  fs.rmSync(PORTA, { force: true });
  let alvo;
  for (const t0 = Date.now(); !alvo && Date.now() - t0 < 40000; await sl(150))
    try {
      alvo = await pagina(p);
    } catch {}
  if (!alvo) {
    filho.kill();
    throw Error("não abriu:\n" + diz.slice(-1500));
  }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r, no) => ((ws.onopen = r), (ws.onerror = no)));
  let id = 0;
  const pede = (method, params) =>
    new Promise((r, no) => {
      const eu = ++id;
      const f = e => {
        const m = JSON.parse(e.data);
        if (m.id !== eu) return;
        ws.removeEventListener("message", f);
        const x = m.result?.exceptionDetails;
        x || m.error ? no(Error(JSON.stringify(x || m.error))) : r(m.result);
      };
      ws.addEventListener("message", f);
      ws.send(JSON.stringify({ id: eu, method, params }));
    });
  const js = async c =>
    (await pede("Runtime.evaluate", { expression: c, awaitPromise: true, returnByValue: true })).result.value;
  for (let i = 0; i < 100 && !(await js('typeof roleta==="function"&&document.readyState==="complete"')); i++)
    await sl(100);
  const r = await usa(js);
  if (fica) {
    const volta = await fica();
    ws.close();
    filho.kill();
    await sl(1000);
    return volta;
  }
  await js("setTimeout(()=>mgt.quit(),50);0");
  const fim = await Promise.race([saiu, sl(15000).then(() => "demorou")]);
  if (fim === "demorou") falhas.push("não fechou " + processos());
  ws.close();
  await sl(500);
  return r;
}
const instala = f => {
  if (WIN) return execFileSync(f, ["/S"], { stdio: "ignore", timeout: 120000 });
  fs.mkdirSync(PASTA, { recursive: true });
  fs.copyFileSync(f, PROG + ".novo");
  fs.chmodSync(PROG + ".novo", 0o755);
  fs.renameSync(PROG + ".novo", PROG);
};
// O desinstalador do Windows se copia para outra pasta e segue sozinho: esperar. A pasta some primeiro, depois
// os atalhos e, por último, o registro. Se algo ficar para trás, o teste acusa no fim da espera.
async function desinstala() {
  if (!WIN) return fs.rmSync(PASTA, { recursive: true });
  execFileSync(path.join(PASTA, `Uninstall ${NOME}.exe`), ["/S"], { stdio: "ignore" });
  const falta = () =>
    fs.existsSync(PASTA) || ATALHOS.some(a => fs.existsSync(a)) || temReg(PROGRAMAS, "/s").includes(NOME);
  for (let i = 0; i < 120 && falta(); i++) await sl(250);
  await sl(1500);
}
const processos = () =>
  WIN
    ? execFileSync("powershell", [
        "-NoProfile",
        "-Command",
        `Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'Mystery|Un_|Uninst' } | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }`,
      ]).toString()
    : "";
// Aperta as teclas nas duas janelas: "quer desinstalar?" e "apagar também os torneios?".
async function desinstalaNaMao(resposta) {
  spawn(path.join(PASTA, `Uninstall ${NOME}.exe`), [], { stdio: "ignore", detached: true }).unref();
  const tecla = (k, foto) =>
    execFileSync("powershell", [
      "-NoProfile",
      "-Command",
      `Start-Sleep 3; Add-Type -AssemblyName System.Windows.Forms,System.Drawing;
       $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height;
       [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.join(FOTOS, foto + ".png")}');
       $w=New-Object -ComObject WScript.Shell; [void]$w.AppActivate('${NOME}'); Start-Sleep -Milliseconds 400; $n=0; foreach($k in '${k}'.Split(' ')){ $w.SendKeys($k); Start-Sleep -Milliseconds 500; $n++;
       [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.join(FOTOS, foto + "-tecla")}' + $n + '.png') }`,
    ]);
  const qual = resposta === "y" ? "sim" : "nao";
  tecla("{ENTER}", qual + "-1");
  tecla(resposta, qual + "-2");
  for (let i = 0; i < 80 && fs.existsSync(PASTA); i++) await sl(250);
  await sl(2000);
}
const arquivos = d =>
  fs.existsSync(d)
    ? fs
        .readdirSync(d, { recursive: true, withFileTypes: true })
        .filter(x => x.isFile())
        .map(x => path.join(x.parentPath, x.name))
    : [];

(async () => {
  await s.abre();
  monta(CASA, DADOS);
  const guardados = JSON.parse(fs.readFileSync(path.join(__dirname, "saves/v0.1.1.json"))),
    { save, espera } = guardados.find(x => x.nome === "liga no meio");
  fs.writeFileSync(path.join(DADOS, "torneio.json"), JSON.stringify(save));
  if (WIN)
    reg(
      "add",
      STEAM,
      "/v",
      "SteamPath",
      "/d",
      path.join(CASA, ".local/share/Steam").replace(/\\/g, "/"),
      "/f",
    );
  const antes = new Set(arquivos(CASA));
  const mesmo = r =>
    ["jogadores", "partidas", "roleta", "ligados", "listas", "textos"]
      .filter(k => JSON.stringify(r[k]) !== JSON.stringify(espera[k]))
      .join();

  instala(velho);
  ok(fs.existsSync(PROG), "instalou");
  for (const a of ATALHOS) ok(fs.existsSync(a), "atalho " + path.basename(path.dirname(a)));
  await abre(async js => {
    ok((await js("mgt.versao")) !== VERSAO, "abriu a versão velha: " + (await js("mgt.versao")));
    ok(!mesmo(await js(RESUMO)), "o torneio salvo abriu " + mesmo(await js(RESUMO)));
    await js('KNOWN.push("Jogou na velha");save()');
    if (!WIN) {
      // o Chromium apaga o ambiente do processo, então o que vale é ver se a biblioteca entrou nele
      const mapas = fs.readdirSync("/proc").flatMap(p => {
        try {
          const dono = fs.readFileSync(`/proc/${p}/cmdline`, "latin1");
          return /^\/tmp\/\.mount_[^\0]*mystery-game-tournament\.bin/.test(dono) &&
            dono.indexOf("--type=") < 0
            ? [fs.readFileSync(`/proc/${p}/maps`, "latin1")]
            : [];
        } catch {
          return [];
        }
      });
      ok(mapas.length && !mapas.some(m => m.includes(ENXERTO)), "a sobreposição da Steam não entra no app");
    }
  });
  const escolhas = fs.readFileSync(path.join(DADOS, "torneio.json"), "utf8");

  // agora como uma pessoa: o app velho acha a versão nova, baixa e troca
  s.arquivo = fs.readFileSync(novo);
  s.lista = [s.lanca(VERSAO, path.basename(novo))];
  await abre(
    async js => {
      for (let i = 0; i < 100 && !(await js('!!q("#bAtualiza")')); i++) await sl(100);
      ok(await js('!!q("#bAtualiza")'), "o app velho avisa da versão nova");
      await js('q("#bAtualiza").click();0');
    },
    async () => {
      let v = "";
      for (const t0 = Date.now(); v !== VERSAO && Date.now() - t0 < 60000; await sl(500))
        if (WIN) {
          // o instalador reabre o app sem a porta de depuração: vale o registro e o programa estar aberto
          if (temReg(PROGRAMAS, "/s", "/v", "DisplayVersion").includes(VERSAO) && processos().includes(PROG))
            v = VERSAO;
        } else
          try {
            const a = await pagina(0),
              w = new WebSocket(a.webSocketDebuggerUrl);
            v = await new Promise((r, no) => {
              w.onerror = w.onclose = no; // o app velho pode fechar no meio da pergunta
              setTimeout(no, 3000);
              w.onopen = () =>
                w.send(
                  JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: "mgt.versao" } }),
                );
              w.onmessage = e => r(JSON.parse(e.data).result?.result?.value);
            });
            if (v === VERSAO)
              ok(
                execFileSync("sh", ["-c", `ls /tmp/.mount_*/mystery-game-tournament.bin | wc -l`])
                  .toString()
                  .trim() === "1",
                "o app novo não segura o velho",
              );
            if (v === VERSAO)
              w.send(
                JSON.stringify({ id: 2, method: "Runtime.evaluate", params: { expression: "mgt.quit()" } }),
              );
          } catch {}
      ok(v === VERSAO, "atualizou pelo app e abriu de novo sozinho: " + (v || processos()));
      if (WIN) execFileSync("taskkill", ["/IM", NOME + ".exe", "/T", "/F"], { stdio: "ignore" });
      await sl(1500);
    },
  );
  s.lista = [];
  await abre(async js => {
    const r = await js(RESUMO);
    ok(
      !mesmo(r) && r.conhecidos.includes("Jogou na velha"),
      "o torneio atravessou a atualização " + mesmo(r),
    );
  });
  ok(
    !fs.existsSync(PROG + ".novo") &&
      !fs.existsSync(path.join(os.tmpdir(), "mystery-game-tournament-atualizacao")),
    "sem sobra do download",
  );
  instala(velho);
  fs.writeFileSync(path.join(DADOS, "torneio.json"), escolhas);

  // e à mão, com o instalador por cima
  instala(novo);
  ok(
    fs.readFileSync(path.join(DADOS, "torneio.json"), "utf8") === escolhas,
    "atualizar não tocou no torneio",
  );
  await abre(async js => {
    ok((await js("mgt.versao")) === VERSAO, "abriu a versão nova: " + (await js("mgt.versao")));
    const r = await js(RESUMO);
    ok(!mesmo(r) && r.conhecidos.includes("Jogou na velha"), "o torneio e as escolhas continuam " + mesmo(r));
    await js(
      'ask=async()=>true;openSlot=(l,k,cb)=>cb();champion=()=>{};(async()=>{const m=atual();if(!m.cur)draw(m);await setWinner(atual(),"a",true)})()',
    );
  });

  await desinstala();
  ok(!fs.existsSync(PASTA), "desinstalou");
  for (const a of ATALHOS) ok(!fs.existsSync(a), "tirou o atalho " + path.basename(path.dirname(a)));
  if (WIN) ok(!temReg(PROGRAMAS, "/s").includes(NOME), "saiu da lista de programas do Windows");
  ok(fs.existsSync(path.join(DADOS, "torneio.json")), "guardou o torneio");
  // o vídeo e o GTK guardam rascunhos do sistema em .cache, para qualquer programa
  const sobras = [...arquivos(CASA)].filter(
    f => !antes.has(f) && !f.startsWith(DADOS) && !/\.cache.(mesa|radv|gtk)/.test(f),
  );
  ok(!sobras.length, "nada fora da pasta de dados " + sobras.slice(0, 5));
  if (WIN) {
    ok(
      !fs.existsSync(path.join(process.env.LOCALAPPDATA, "mystery-game-tournament-updater")),
      "sem cópia do instalador esquecida",
    );
    // agora como uma pessoa: respondendo às janelas do desinstalador
    instala(novo);
    await desinstalaNaMao("{ENTER}");
    ok(
      !fs.existsSync(PASTA) && fs.existsSync(path.join(DADOS, "torneio.json")),
      "só com Enter, guarda o torneio",
    );
    instala(novo);
    await desinstalaNaMao("y"); // a letra de Yes: o Windows do GitHub é em inglês, e a seta não chega à janela
    ok(
      !fs.existsSync(PASTA) && !fs.existsSync(DADOS),
      "com Sim, apaga tudo. Sobrou: " + arquivos(DADOS).slice(0, 8) + processos(),
    );
  }
})()
  .catch(e => falhas.push("ERRO " + e.stack))
  .finally(() => {
    s.fecha();
    if (WIN && temReg(STEAM)) reg("delete", STEAM, "/f");
    fs.rmSync(T, { recursive: true, force: true, maxRetries: 5 });
    console.log(`${n} passaram, ${falhas.length} falharam`);
    falhas.forEach(f => console.log("  ✗ " + f));
    process.exit(falhas.length ? 1 : 0);
  });
