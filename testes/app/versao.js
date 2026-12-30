// Versão nova: o aviso ao abrir, cancelar, os erros e a troca do arquivo. No lugar do AppImage, um roteiro que não faz nada.
const fs = require("fs"),
  path = require("path"),
  { app } = require("electron"),
  s = require("../apoio/lancamentos.js")(),
  LINUX = process.platform === "linux",
  IMAGEM = path.join(process.env.MGT_SAIDA, "Meu App.AppImage"),
  NOME = LINUX ? "Mystery-Game-Tournament.AppImage" : "Mystery-Game-Tournament-Instalador.exe";
process.env.MGT_ATUALIZA = "http://127.0.0.1:1/lista"; // só para o app saber que é teste; o endereço vem logo abaixo
process.env.MGT_PARADO = "1500";
if (LINUX) {
  fs.writeFileSync(IMAGEM, "#!/bin/sh\n# velho\n", { mode: 0o755 });
  process.env.APPIMAGE = IMAGEM;
}
s.arquivo = Buffer.from("#!/bin/sh\n# novo\n" + "#".repeat(400000) + "\n");
s.abre().then(u => {
  process.env.MGT_ATUALIZA = u + "/lista";
  s.lista = [s.lanca("9.8.7", NOME)];
});
require("../apoio/janela.js")(async ({ js, ate, shot, sl, dados, resultado }) => {
  const falhas = [];
  let n = 0,
    fechou = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  const diz = async (re, t) => {
    const x = await js('q("#modalBox").textContent');
    ok(re.test(x), t + ": " + x.slice(0, 200));
  };
  const velho = () => !LINUX || /velho/.test(fs.readFileSync(IMAGEM, "utf8"));
  app.quit = () => fechou++; // o teste ainda precisa da janela

  await ate("NOVA");
  await ate('shown(q("#modal"))');
  await diz(/Versão 9\.8\.7 disponível.*Primeira <b>coisa<\/b>/s, "avisa ao abrir, com o texto escapado");
  ok(await js('cur?.id==="bMClose"'), "o cursor não começa em Atualizar");
  ok(!s.pedidos.some(p => p.url === "/arquivo"), "não baixou sem aceitar");
  ok(s.pedidos.length === 1, "um pedido só: " + s.pedidos.length);
  ok(!/linux|windows|electron/i.test(s.pedidos[0].cabecalhos["user-agent"]), "não conta qual é o PC");
  await shot("aviso");
  await js('q("#bMClose").click();0');
  await shot("inicio");
  ok(await js('!!q("#bNova")&&items().includes(q("#bNova"))'), "o botão fica no início");

  // cancelar no meio, com a internet parada
  s.modo = "lento";
  await js('q("#bNova").click();q("#bAtualiza").click();0');
  await ate('/Baixando/.test(q("#progV")?.textContent)');
  await shot("baixando");
  await js('q("#bMClose").click();0');
  await sl(500);
  ok(await js('!shown(q("#modal"))'), "cancelou");
  const erra = async (modo, re) => {
    s.modo = modo;
    await js("telaNova();atualizaAgora();0");
    await ate('q("#bTenta")');
    await diz(re, modo);
    ok(velho() && !fechou && !fs.existsSync(IMAGEM + ".novo"), modo + ": a versão velha continua inteira");
  };
  await erra("lento", /sem internet, ou a conexão caiu/);
  await erra("cai", /sem internet, ou a conexão caiu/);
  await erra("trocado", /descartado/);
  await erra("503", /não respondeu direito \(HTTP 503\)/);
  await shot("erro");
  if (LINUX) {
    fs.chmodSync(path.dirname(IMAGEM), 0o555);
    s.modo = "ok";
    await js('q("#bTenta").click();0');
    await ate('q("#bTenta")');
    await diz(/não pode gravar na pasta/, "pasta protegida");
    fs.chmodSync(path.dirname(IMAGEM), 0o755);
  }

  // Ajustes: ligar, desligar e procurar
  await js('fechaModal();NOVA=null;irPara("ajustes");q("#bVersao").click();0');
  await shot("ajustes");
  await js('q("#bAuto").click();0');
  ok(JSON.parse(fs.readFileSync(dados + "/config.json")).versao === false, "guardou desligado");
  await js('q("#bAuto").click();0');
  ok(JSON.parse(fs.readFileSync(dados + "/config.json")).versao === true, "guardou ligado");
  s.lista = [];
  s.modo = "ok";
  await js('q("#bProcura").click();0');
  await ate('!q("#progV")');
  await diz(/já tem a última/, "nada novo");
  s.modo = "503";
  await js("procuraAgora();0");
  await ate('!q("#progV")');
  await diz(/Não deu para procurar/, "erro ao procurar");
  s.modo = "ok";
  s.lista = [s.lanca("9.8.7", NOME)];
  await js("procuraAgora();0");
  await ate('q("#bAtualiza")');

  await js('q("#bAtualiza").click();0');
  for (let i = 0; i < 80 && !fechou; i++) await sl(100);
  ok(fechou === 1, "baixou e fechou para trocar");
  if (LINUX) {
    ok(fs.readFileSync(IMAGEM).equals(s.arquivo), "o arquivo é o novo");
    ok(fs.statSync(IMAGEM).mode & 0o100, "e pode ser executado");
    ok(!fs.existsSync(IMAGEM + ".novo"), "sem sobra");
  }
  s.fecha();
  resultado(n, falhas);
});
