// Quem já usava o app antes dos idiomas usava em português: ao atualizar, continua assim, mesmo com o sistema em japonês.
const fs = require("fs"),
  dados = process.env.MGT_DADOS;
process.env.MGT_IDIOMA = "ja";
fs.mkdirSync(dados, { recursive: true });
fs.writeFileSync(dados + "/torneio.json", JSON.stringify({ S: null, H: [], known: ["Ana"] }));
require("../apoio/janela.js")(async ({ js, resultado }) => {
  const falhas = [];
  if ((await js("TX.idioma")) !== "pt-BR") falhas.push("trocou o idioma de quem já usava");
  if (JSON.parse(fs.readFileSync(dados + "/config.json")).idioma !== "pt-BR")
    falhas.push("não gravou o português");
  if (!(await js('KNOWN.includes("Ana")'))) falhas.push("perdeu os nomes");
  resultado(3 - falhas.length, falhas);
});
