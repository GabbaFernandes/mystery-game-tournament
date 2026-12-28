// Verificações simples para os testes sem janela.
const falhas = [];
let n = 0;
exports.ok = (c, t) => (c ? n++ : falhas.push(t));
exports.fim = () => {
  falhas.forEach(f => console.log("  ✗", f));
  console.log(`${n} passaram, ${falhas.length} falharam`);
  process.exit(falhas.length ? 1 : 0);
};
exports.pasta = () => require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "mgt-"));
