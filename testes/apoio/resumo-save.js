// O que a pessoa vê de um save aberto, em uma expressão que roda dentro do app. A versão antiga anota o dela, e a nova
// precisa mostrar o mesmo. Só usa funções que existem desde a 0.1.0; mudou o nome de uma delas? Ajuste aqui.
module.exports = `(()=>{const T=emJogo()?S.T:null,m=T&&atual();return {
  jogadores:S.players,conhecidos:KNOWN,opcoes:S.opts,som:SOM,desfazer:H.length,guardado:ANT?JSON.parse(ANT.S).players:null,
  campeao:T?.camp??null,partidas:T?T.ms.map(x=>[x.nome,pname(x.a),pname(x.b),x.w,x.games.map(g=>G[g.g].nome+":"+g.w).join()].join(" | ")):[],
  daVez:m?[m.nome,pname(m.a),pname(m.b),m.cur?G[m.cur.g].nome:null]:null,
  roleta:roleta().map(id=>G[id].nome).sort(),ligados:ligados().map(g=>g.nome).sort(),
  listas:B.listas.map(l=>[l.nome,l.ids.length]),pacotes:B.pacotes.map(p=>p.nome),
  textos:["luta1","luta2","mteste","xCara ou Coroa"].map(id=>[G[id].nome,G[id].regras])}})()`;
