/* Versão nova do app: procurar, contar o que mudou, baixar e trocar. Nada é baixado sem a pessoa aceitar. */
let NOVA = null; // a versão mais nova encontrada, se houver
const resumoVersao = () =>
  NOVA
    ? TX.versao.disponivel(NOVA.versao)
    : !mgt.versaoCfg().pode
      ? TX.versao.naoAtualiza
      : TX.versao.resumo(mgt.versaoCfg().liga);
// Sem internet ou com erro, fica quieto: quem abriu o app quer jogar.
async function procuraAoAbrir() {
  const r = await mgt.versaoNova(false);
  if (!r.nova) return;
  NOVA = r.nova;
  // só interrompe se a pessoa está parada no início; senão, o botão fica lá esperando
  if (layer() !== document.body) return;
  if (tela === "inicio" || tela === "ajustes") render();
  if (tela === "inicio") telaNova();
}
function telaVersao() {
  const c = mgt.versaoCfg();
  if (NOVA) return telaNova();
  modal(
    `<h2>${TX.versao.titulo(esc(mgt.versao))}</h2>` +
      (c.pode
        ? `<p>${TX.versao.explica}</p>
    <div class="row"><button class="gold" id="bProcura">${TX.versao.procurar}</button></div>
    <div class="pads" style="margin-top:14px"><div class="pasta"><div><b>${TX.versao.aoAbrir}</b><small>${TX.versao.aoAbrirTxt}</small></div><button id="bAuto">${c.liga ? TX.comum.ligado : TX.comum.desligado}</button></div></div>`
        : `<p>${TX.versao.copiaTxt}</p>`),
  );
  if (!c.pode) return setCur($("#bMClose"));
  $("#bProcura").onclick = procuraAgora;
  $("#bAuto").onclick = () => {
    mgt.versaoLiga(!c.liga);
    telaVersao();
    setCur($("#bAuto"));
  };
  setCur($("#bProcura"));
}
async function procuraAgora() {
  modal(`<h2>${TX.versao.titulo(esc(mgt.versao))}</h2><p id="progV">${TX.versao.procurando}</p>`);
  setCur($("#bMClose"));
  const r = await mgt.versaoNova(true);
  if (r.nova) NOVA = r.nova;
  if (!olhando()) return;
  if (r.nova) return telaNova();
  modal(
    r.erro
      ? `<h2>${TX.versao.naoProcurou}</h2><p>${esc(porQueNaoAtualizou(r.erro))}</p>`
      : `<h2>${TX.versao.ultima}</h2><p>${TX.versao.ultimaTxt(esc(mgt.versao))}</p>`,
  );
  setCur($("#bMClose"));
}
// A pessoa continua na janela do andamento? Se fechou, nada pode abrir por cima nem reiniciar o app.
const olhando = () => !!$("#progV") && layer().id === "modal";
function telaNova() {
  modal(
    `<h2>${TX.versao.nova(esc(NOVA.versao))}</h2><p>${TX.versao.voceTem(esc(mgt.versao))}</p>
    ${NOVA.novidades.length ? `<ul>${NOVA.novidades.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <p class="muted">${TX.versao.tamanho(Math.ceil(NOVA.tamanho / 1e6))}</p>
    <div class="row"><button class="gold" id="bAtualiza">${TX.versao.atualizar}</button></div>`,
    TX.comum.agoraNao,
  );
  $("#bAtualiza").onclick = atualizaAgora;
  setCur($("#bMClose")); // abre sozinha: um A sem ler não pode começar a atualizar
}
async function atualizaAgora() {
  modal(
    `<h2>${TX.versao.atualizando(esc(NOVA.versao))}</h2><p id="progV">${TX.versao.conectando}</p><p class="muted">${TX.versao.fecharCancela}</p>`,
    TX.comum.cancelar,
  );
  $("#bMClose").onclick = () => {
    mgt.versaoCancela();
    fechaModal();
  };
  setCur($("#bMClose"));
  let r = await mgt.versaoBaixa();
  if (!olhando()) return;
  if (!r.erro) {
    $("#progV").textContent = TX.versao.trocando;
    $("#bMClose").disabled = true;
    save();
    r = await mgt.versaoInstala();
    if (!r.erro) return;
  }
  modal(
    `<h2>${TX.versao.naoAtualizou}</h2><p>${esc(porQueNaoAtualizou(r.erro))}</p><p class="muted">${TX.versao.continua(esc(mgt.versao))}</p><div class="row"><button class="gold" id="bTenta">${TX.comum.tentarDeNovo}</button></div>`,
  );
  $("#bTenta").onclick = atualizaAgora;
  setCur($("#bTenta"));
}
mgt.onVersao(m => {
  if (m.fase === "baixando" && olhando()) $("#progV").textContent = TX.versao.baixando(m.p);
});
function porQueNaoAtualizou(erro) {
  if (/ENOSPC|no space/i.test(erro)) return TX.comum.discoCheio;
  if (/EACCES|EPERM|EROFS/.test(erro)) return TX.versao.semPermissao;
  if (/diferente do publicado/.test(erro)) return TX.versao.arquivoRuim;
  if (/HTTP (403|429)/.test(erro)) return TX.versao.esperar;
  if (/^HTTP/.test(erro)) return TX.versao.githubRuim(erro);
  if (/fetch|network|timeout|terminated|aborted|socket|ECONN|ENOTFOUND/i.test(erro)) return TX.versao.semRede;
  return TX.comum.deuErrado(erro);
}
