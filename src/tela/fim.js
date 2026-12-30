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
      ? `<h2>⚠ Recuperei o torneio</h2><p>O arquivo estava estragado, então abri a cópia anterior. Confiram se falta o último resultado.</p>`
      : `<h2>⚠ Não consegui abrir o torneio</h2><p>O arquivo e a cópia estão estragados. Guardei o arquivo na pasta de dados do app, com "estragado" no nome.</p>`,
    "Entendi",
  );
  setCur($("#bMClose"));
}
procuraAoAbrir();
requestAnimationFrame(frame); // só agora: frame() usa funções de todos os arquivos
