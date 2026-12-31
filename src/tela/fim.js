/* Último a carregar: tudo já existe. */
irPara("inicio");
try {
  if (sessionStorage.aviso) {
    flash(sessionStorage.aviso);
    delete sessionStorage.aviso;
  }
  if (sessionStorage.tela) {
    irPara(sessionStorage.tela);
    delete sessionStorage.tela;
  }
} catch {}
if (!STEAM.info?.quando) {
  telaPrimeira();
  setCur($("#bGo1")); // nunca em cima da opção que envia nomes: um A sem ler não pode ligar nada
}
// O arquivo do torneio não abriu? Dizer o que aconteceu, em vez de começar do zero em silêncio.
const comoAbriu = mgt.situacao();
if (comoAbriu === "copia" || comoAbriu === "perdido") {
  modal(
    comoAbriu === "copia"
      ? `<h2>${TX.recupera.copia}</h2><p>${TX.recupera.copiaTxt}</p>`
      : `<h2>${TX.recupera.perdido}</h2><p>${TX.recupera.perdidoTxt}</p>`,
    TX.comum.entendi,
  );
  setCur($("#bMClose"));
}
procuraAoAbrir();
requestAnimationFrame(frame); // só agora: frame() usa funções de todos os arquivos
