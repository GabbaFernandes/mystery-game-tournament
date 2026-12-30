/* Versão nova do app: procurar, contar o que mudou, baixar e trocar. Nada é baixado sem a pessoa aceitar. */
let NOVA = null; // a versão mais nova encontrada, se houver
const resumoVersao = () =>
  NOVA
    ? `⬆ A ${NOVA.versao} está disponível`
    : !mgt.versaoCfg().pode
      ? "Esta cópia não se atualiza sozinha"
      : `Procurar versão nova. Ao abrir: ${mgt.versaoCfg().liga ? "ligado" : "desligado"}`;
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
    `<h2>Versão ${esc(mgt.versao)}</h2>` +
      (c.pode
        ? `<p>O app pergunta ao GitHub, onde ele é publicado, qual é a última versão. Nada sobre você, os jogos ou o torneio é enviado.</p>
    <div class="row"><button class="gold" id="bProcura">Procurar versão nova</button></div>
    <div class="pads" style="margin-top:14px"><div class="pasta"><div><b>Procurar ao abrir o app</b><small>Só avisa. Para baixar, você precisa aceitar</small></div><button id="bAuto">${c.liga ? "Ligado" : "Desligado"}</button></div></div>`
        : `<p>Só o instalador de Windows e o AppImage se atualizam sozinhos. Esta cópia roda de uma pasta: para atualizar, troque a pasta ou passe para um dos dois.</p>`),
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
  modal(`<h2>Versão ${esc(mgt.versao)}</h2><p id="progV">Procurando…</p>`);
  setCur($("#bMClose"));
  const r = await mgt.versaoNova(true);
  if (r.nova) NOVA = r.nova;
  if (!olhando()) return;
  if (r.nova) return telaNova();
  modal(
    r.erro
      ? `<h2>Não deu para procurar</h2><p>${esc(porQueNaoAtualizou(r.erro))}</p>`
      : `<h2>✔ Você já tem a última versão</h2><p>É a ${esc(mgt.versao)}.</p>`,
  );
  setCur($("#bMClose"));
}
// A pessoa continua na janela do andamento? Se fechou, nada pode abrir por cima nem reiniciar o app.
const olhando = () => !!$("#progV") && layer().id === "modal";
function telaNova() {
  modal(
    `<h2>⬆ Versão ${esc(NOVA.versao)} disponível</h2><p>Você tem a ${esc(mgt.versao)}.</p>
    ${NOVA.novidades.length ? `<ul>${NOVA.novidades.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <p class="muted">São ${Math.ceil(NOVA.tamanho / 1e6)} MB. O app fecha e abre de novo sozinho. O torneio e as escolhas continuam.</p>
    <div class="row"><button class="gold" id="bAtualiza">Atualizar agora</button></div>`,
    "Agora não",
  );
  $("#bAtualiza").onclick = atualizaAgora;
  setCur($("#bMClose")); // abre sozinha: um A sem ler não pode começar a atualizar
}
async function atualizaAgora() {
  modal(
    `<h2>⬆ Atualizando para a ${esc(NOVA.versao)}</h2><p id="progV">Conectando…</p><p class="muted">Fechar esta janela cancela.</p>`,
    "Cancelar",
  );
  $("#bMClose").onclick = () => {
    mgt.versaoCancela();
    fechaModal();
  };
  setCur($("#bMClose"));
  let r = await mgt.versaoBaixa();
  if (!olhando()) return;
  if (!r.erro) {
    $("#progV").textContent = "Trocando a versão. O app já volta…";
    $("#bMClose").disabled = true;
    save();
    r = await mgt.versaoInstala();
    if (!r.erro) return;
  }
  modal(
    `<h2>Não deu para atualizar</h2><p>${esc(porQueNaoAtualizou(r.erro))}</p><p class="muted">A versão ${esc(mgt.versao)} continua funcionando.</p><div class="row"><button class="gold" id="bTenta">Tentar de novo</button></div>`,
  );
  $("#bTenta").onclick = atualizaAgora;
  setCur($("#bTenta"));
}
mgt.onVersao(m => {
  if (m.fase === "baixando" && olhando()) $("#progV").textContent = `Baixando… ${m.p}%`;
});
function porQueNaoAtualizou(erro) {
  if (/ENOSPC|no space/i.test(erro)) return "O disco está cheio. Libere uns 300 MB e tente de novo.";
  if (/EACCES|EPERM|EROFS/.test(erro))
    return "O app não pode gravar na pasta onde está. Mova o arquivo para uma pasta sua e tente de novo.";
  if (/diferente do publicado/.test(erro))
    return "O arquivo não chegou igual ao publicado, então foi descartado. Tente de novo.";
  if (/HTTP (403|429)/.test(erro)) return "O GitHub pediu para esperar. Tente de novo daqui a uma hora.";
  if (/^HTTP/.test(erro)) return `O GitHub não respondeu direito (${erro}). Tente de novo mais tarde.`;
  if (/fetch|network|timeout|terminated|aborted|socket|ECONN|ENOTFOUND/i.test(erro))
    return "Parece que este PC está sem internet, ou a conexão caiu no meio. Conecte e tente de novo.";
  return `Algo deu errado: ${erro}. Tente de novo.`;
}
