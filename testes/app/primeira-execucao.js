// Primeira execução limpa: nada embutido, nenhuma conexão antes do botão, leitura certa e releitura.
// A base pública é servida aqui mesmo; o servidor conta os pedidos.
const http = require("http"),
  { baseZip, versus, jogos } = require("../apoio/biblioteca.js");
const pedidos = [];
const servidor = http
  .createServer((q, r) => {
    pedidos.push(q.url);
    const z = baseZip();
    r.writeHead(200, { "content-length": z.length });
    r.end(z);
  })
  .listen(0, "127.0.0.1");
process.env.MGT_BASE = "http://127.0.0.1:0"; // trocado abaixo, quando a porta é conhecida
servidor.on(
  "listening",
  () => (process.env.MGT_BASE = `http://127.0.0.1:${servidor.address().port}/base.zip`),
);
require("../apoio/janela.js")(async ({ js, shot, sl, ate, fs, dados, w, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  ok(
    await js(
      "GAMES.length===0&&STEAM.pacote===0&&!STEAM.info.quando&&KNOWN.length===0&&B.pacotes.length===0",
    ),
    "nada embutido",
  );
  ok(
    await js('cur?.id!=="bLoja"&&!!q("#bGo1")&&!STEAM.info.loja'),
    "abre na boas-vindas, com o envio de nomes desligado",
  );
  await shot("boas-vindas");
  await js('q("#bLoja").click();0');
  ok(JSON.parse(fs.readFileSync(dados + "/config.json")).loja === true, "ligar a loja fica salvo");
  await js('q("#bLoja").click();0');
  ok(JSON.parse(fs.readFileSync(dados + "/config.json")).loja === false, "desligar também");
  await js('fechaModal();irPara("jogadores");q("#nameIn").focus();0');
  w.webContents.insertText("palavra errrada");
  await sl(3000);
  ok(
    !fs.existsSync(dados + "/Dictionaries") || !fs.readdirSync(dados + "/Dictionaries").length,
    "o Chromium não baixou dicionário",
  );
  const credito =
    '/LaunchBox Games Database/.test(q("#modalBox .credito")?.textContent)&&/fórum/.test(q(".credito").textContent)';
  ok(await js("telaPrimeira()," + credito), "crédito na primeira execução");
  await sl(300);
  await shot("credito");
  ok(await js("telaPastas()," + credito), "crédito em Biblioteca");
  await sl(300);
  await shot("biblioteca");
  ok(pedidos.length === 0, "nenhum pedido antes do botão");
  ok((await js('fetch("https://example.com").then(()=>1,()=>0)')) === 0, "a janela não acessa a rede");
  await js('irPara("inicio");telaPrimeira();q("#bGo1").click();0');
  await ate('!q("#prog")', 40000);
  await shot("pronta");
  ok(pedidos.join() === "/base.zip", "um pedido só: " + pedidos.join());
  ok((await js("GAMES.length")) === versus, "todos os versus: " + (await js("GAMES.length")));
  ok(await js("GAMES.every(g=>regrasDe(g).length)"), "todo jogo tem regra");
  ok(
    (await js("aConfirmar().map(g=>g.nome).filter(x=>/Será/.test(x)).length")) === 4,
    "as dúvidas vão para conferir",
  );
  ok(
    await js(
      '(()=>{const f=[];flash=x=>f.push(x);irPara("ajustes");telaPastas();const s=STEAM.ids.slice();STEAM.ids=s.slice(2).concat("999");relerSteam();q("#bReler").click();return /2 novos, 1 saiu/.test(f[0])&&/nada mudou/.test(f[1])})()',
    ),
    "reler conta o que mudou",
  );
  ok(jogos.length > versus, "há jogos sem versus na biblioteca");
  resultado(n, falhas);
  servidor.close();
});
