// Em que idioma o app fala. Cada idioma é um arquivo de src/textos/; para acrescentar um, crie o arquivo e ponha o nome aqui.
const IDIOMAS = ["pt-BR", "en", "es", "ja", "fr"]; // a ordem é a da lista em Ajustes
const textos = Object.fromEntries(IDIOMAS.map(i => [i, require(`../textos/${i}.js`)]));
let atual = "pt-BR";

// O primeiro idioma da lista do sistema que o app conhece: "es-MX" serve para "es". Se nenhum servir, inglês.
function doSistema(lista) {
  const base = x => String(x).toLowerCase().split(/[-_]/)[0];
  for (const l of lista) {
    const i = IDIOMAS.find(i => base(i) === base(l));
    if (i) return i;
  }
  return "en";
}
// escolha = um idioma, ou "auto" para seguir o sistema.
const usa = (escolha, sistema) =>
  (atual = IDIOMAS.includes(escolha) ? escolha : doSistema(process.env.MGT_IDIOMA?.split(",") || sistema));

module.exports = {
  IDIOMAS,
  doSistema,
  usa,
  atual: () => atual,
  lista: () => IDIOMAS.map(id => ({ id, nome: textos[id].nomeDoIdioma })),
  // sempre os do idioma de agora: use TX.area.texto na hora, sem guardar pedaços ao carregar o arquivo
  TX: new Proxy({}, { get: (_, k) => textos[atual][k] }),
};
