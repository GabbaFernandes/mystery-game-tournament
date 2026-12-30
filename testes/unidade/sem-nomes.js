// O diagnóstico não pode dizer de quem é o PC, quem joga nem o que tem na biblioteca.
const os = require("os"),
  { limpa, anota, relatorio } = require("../../src/principal/diagnostico.js");
let n = 0;
const falhas = [];
const ok = (c, t) => (c ? n++ : falhas.push(t));
console.error = () => {};
const nomes = ["Ana", "Zé Luís", "Punho Lendário 3", "R.E.V. (2)", "x"];
for (const [texto, naoPode, pode] of [
  ["ENOENT: no such file, open '/home/fulano/.config/App/torneio.json'", /fulano|torneio/, /ENOENT/],
  ["ENOENT, open 'C:\\Users\\Fulano de Tal\\AppData\\x.json'", /Fulano|AppData/, /ENOENT/],
  ["EACCES: permission denied, scandir '/run/media/beltrano/Meu Cartão'", /beltrano|Cartão/, /EACCES/],
  ["at migra (file:///home/fulano/app/src/tela/app.js:30:5)", /fulano/, /src\/tela\/app\.js:30/],
  ["at le (C:\\Users\\Fulano\\app\\src\\principal\\disco.js:5:9)", /Fulano/, /disco\.js:5/],
  [
    "at le (/tmp/.mount_abc/resources/app.asar/src/principal/disco.js:5:9)",
    /mount/,
    /src\/principal\/disco\.js:5/,
  ],
  [
    "pasta de " + os.homedir() + " de " + os.userInfo().username,
    new RegExp(os.userInfo().username),
    /pasta de/,
  ],
  ["ANA perdeu para Zé Luís em Punho Lendário 3 e R.E.V. (2)", /ana|luís|punho|r\.e\.v/i, /perdeu para/],
  ["Banana não é nome", /‹/, /Banana não é nome/],
  ["HTTP 503 em 3/4 e 12:30", /‹/, /HTTP 503 em 3\/4 e 12:30/],
]) {
  const r = limpa(texto, nomes);
  ok(!naoPode.test(r) && pode.test(r), `${texto} virou ${r}`);
}
anota("erro: Ana sumiu de /home/fulano/x");
for (let i = 0; i < 60; i++) anota("jogo: aberto");
anota("erro: Ana");
const r = relatorioSemElectron();
function relatorioSemElectron() {
  process.env.APPIMAGE = "x"; // sem isto, ele pergunta ao Electron, que aqui não existe
  return relatorio({ linhas: [["Jogos", "3 lidos"]], nomes });
}
ok(/Jogos: 3 lidos/.test(r) && /Versão: \d/.test(r) && /Sistema: \S/.test(r), "traz os dados");
ok(!/Ana|fulano/.test(r), "sem nomes no relatório");
ok(r.split("\n").filter(l => /min\d\ds/.test(l)).length === 40, "guarda só os 40 últimos");
console.log(`${n} passaram, ${falhas.length} falharam`);
falhas.forEach(f => console.log("  ✗ " + f));
process.exit(falhas.length ? 1 : 0);
