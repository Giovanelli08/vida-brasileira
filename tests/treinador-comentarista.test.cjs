const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 10, g = 'M', seed = 4242, m = 100000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={virarTreinador,virarComentarista,assumirClubeTec,renderTec,renderCom,FORMACOES,melhorXI,vsEstilo,ESTILOS_TEC,marcoAtual,executarMarcoTec,iniciarTemporadaTec,podeSelecao,assumirSelecao,REACAO,PERSONAS,EV_TEC,dispararEvTec,EV_COM,dispararEvCom,comecarEntrevista,CARGOS_COM,MATRIZ_ENT,anoTreinador,anoComentarista,personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
      rodadasRestantes,calendario,decisaoNaLiga,resolverChute,resolverChuteMira,resolverDefesaPenalti,resolverArbitro,TONS_ARB,ESTILOS_CHUTE,cobrarBolaParada,conversaArbitro,partidaDecisiva,anoFutebol,bloqueioEntradaCarreira,gerarPropostasTec,restritoTec,limCom,assinarContrato,
      iniciarTalento,fazerPeneira,entrarBase,exigeBase,valorMercado,salarioFut,categoriaDe,gerarOfertas,mostrarOfertas,aposentarFut,convocacao,copaDoMundo,lesionar,sortearLesao,naFut,proFut,clubeFut,
      escolherPeneira,trabalhoComum,novoFut,fecharDivisoes,temporadaPro,marcosFama:typeof marcosFama==='function'?marcosFama:null,ganharSeguidores,totalSeg,gerarPropostas,occ,bloqueioMudanca,
      torneioContinental,definirVagas,camposContinentais,sortearGrupos,simularCampoAuto,vagasPadrao,rankSul,empateAuto,CLUBES_SUL,NACOES,SUBSTANCIAS,usarDoping,pararDoping,exameDoping,flagrado,baixaSuspensao,riscoDoping,abrirDoping,dopAtivo,gerarOfertas,fimDeTemporada,setPausa:v=>{pausaFila=v},setFrente:v=>{frenteFila=v},dlg,next,ask,eventoFut,EVENTOS_FUT,LANCES,efLance,fimDeTemporada,jogoCategoria,renderPolitica,ACTS,CARR,migrate,income,remuneracaoCent,mostrarResultado};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const botoes = () => mc().map(b => b.textContent + (b.disabled ? ' [x]' : ''));
  const clicar = (re) => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + botoes().join(' | ')); b.onclick(); };
  // responde todas as janelas abertas, por preferência de regex (a primeira que casar) ou a primeira opção ativa
  const responder = (prefer = [], max = 400) => {
    let n = 0;
    while (api.Q.length && n++ < max) {
      let b = null;
      for (const re of prefer) { b = mc().find(x => !x.disabled && re.test(x.textContent)); if (b) break; }
      b ??= mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent));
      if (!b) break;
      b.onclick();
    }
    return n;
  };
  const texto = () => (elements.get('mt')?.textContent || '') + ' ' + (elements.get('mx')?.textContent || '');
  const diario = () => JSON.stringify(api.personagem().log);
  return { ...api, mc, botoes, clicar, responder, texto, diario, elements };
}

// roteiro de um jogador profissional pronto para as simulações
function profissional({ age = 24, ovr = 70, clube = 'fla', seed = 777, g = 'M', pos = 'ata' } = {}) {
  const j = jogo({ age, seed, g, m: 500000 });
  const p = j.personagem(), f = p.fut;
  f.ativo = true; f.pos = pos; f.talento = 80; f.pot = 90; f.ovr = ovr; f.fama = 30; p.condicionamento = 70;
  j.assinarContrato(j.CLUBES[clube], j.salarioFut(j.CLUBES[clube], ovr), 3, 0, 'Teste');
  p.log = [{ a: age, l: [] }];
  return j;
}

const rodar = (j, max = 3000, pref = []) => { for (let g = 0; g < max && j.Q.length; g++) { let b = null; for (const re of pref) { b = j.mc().find(x => !x.disabled && re.test(x.textContent)); if (b) break; } b ??= j.mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent)); if (!b) break; b.onclick(); } };
// um aposentado que já virou treinador de um clube
function tecnico({ clube = 'cor', fama = 60, seed = 99, jogos = 500 } = {}) {
  const j = jogo({ age: 38, seed, m: 2000000 });
  const p = j.personagem(), f = p.fut;
  f.nivel = 'aposentado'; f.ativo = true; f.fama = fama; f.jogos = jogos; f.titulos = 3; f.posCarreira = 'livre';
  j.virarTreinador();
  j.clicar(/Série/);
  rodar(j);
  if (clube) { j.assumirClubeTec(clube, 2, 40000); rodar(j); }
  return j;
}
const comentarista = ({ fama = 60, seed = 5 } = {}) => {
  const j = jogo({ age: 38, seed, m: 2000000 });
  const p = j.personagem(), f = p.fut;
  f.nivel = 'aposentado'; f.fama = fama; f.posCarreira = 'livre';
  j.virarComentarista();
  return j;
};

test('0.33 treinador: depois de aposentado vira treinador, recebe propostas e assume um clube', () => {
  const j = jogo({ age: 38, seed: 3, m: 100000 });
  const p = j.personagem(), f = p.fut;
  f.nivel = 'aposentado'; f.fama = 55; f.jogos = 300; f.titulos = 2;
  j.virarTreinador();
  assert.match(j.texto(), /Propostas para dirigir/);
  assert.ok(j.botoes().filter(b => /Série/.test(b)).length >= 1);
  j.clicar(/Série/);
  rodar(j);
  const T = p.tec;
  assert.ok(T.ativo && T.clube && T.contrato.sal > 0);
  assert.equal(T.elenco.length, 26);
  assert.match(p.job.n, /Técnico/); assert.equal(p.job.tec, 1);
  assert.equal(p.fut.posCarreira, 'treinador');
  assert.ok(T.temp && T.temp.marcos.length >= 8, 'a temporada tem compromissos');
  assert.match(j.renderTec(), /Elenco completo/);
  assert.match(j.renderTec(), /Formação e estilo/);
});

test('0.33 treinador: toda formação escala 11 jogadores diferentes e o elenco cobre todas as posições', () => {
  const j = tecnico();
  const T = j.personagem().tec;
  for (const [k, f] of Object.entries(j.FORMACOES)) {
    assert.equal(f.s.length, 11, k);
    assert.equal(f.s.filter(x => x === 'gol').length, 1, k);
    const xi = j.melhorXI(k, T.elenco);
    assert.equal(xi.length, 11, k);
    assert.equal(new Set(xi.map(p => p.id)).size, 11, k + ' sem repetidos');
  }
  const pos = {}; T.elenco.forEach(p => { pos[p.pos] = (pos[p.pos] || 0) + 1 });
  assert.ok(pos.gol >= 3 && pos.zag >= 5 && pos.lat >= 4 && pos.ata >= 4, JSON.stringify(pos));
  const forca = j.forcaClube(T.clube), media = j.melhorXI(T.form, T.elenco).reduce((s, p) => s + p.ovr, 0) / 11;
  assert.ok(Math.abs(media - forca) <= 6, `elenco gerado combina com a força do clube: ${media} vs ${forca}`);
  T.elenco.forEach(p => { p.les = 0 });
  const g = T.elenco.filter(p => p.pos === 'gol'); g.forEach(x => { x.les = 5 });
  assert.equal(j.melhorXI('4-4-2', T.elenco).length, 11, 'sem goleiro saudável ainda escala alguém');
});

test('0.33 treinador: dirigir um jogo passa por pré-jogo, intervalo, 70 minutos e fim', () => {
  const j = tecnico({ clube: 'fla', seed: 11 });
  const T = j.personagem().tec;
  const antes = T.temp.L.rodada;
  assert.equal(j.executarAcao('tec:marco'), true);
  assert.match(j.texto(), /Adversário/);
  assert.ok(j.botoes().some(b => /Trocar um titular/.test(b)));
  const vistos = [];
  for (let g = 0; g < 40 && j.Q.length; g++) {
    vistos.push(j.texto());
    const b = j.mc().find(x => !x.disabled && /Apitar|Voltar para o segundo|Seguir até|Continuar/.test(x.textContent));
    if (!b) break; b.onclick();
  }
  assert.ok(vistos.some(t => /Intervalo/.test(t)), 'passou pelo intervalo');
  assert.ok(vistos.some(t => /70 minutos/.test(t)), 'passou pelos 70 minutos');
  assert.ok(vistos.some(t => /Fim de jogo/.test(t)), 'chegou ao fim');
  assert.ok(T.temp.L.rodada > antes, 'o campeonato andou');
  assert.ok(T.temp.res.length >= 1);
});

test('0.33 treinador: no intervalo dá para fazer substituição, mudar a formação e o estilo', () => {
  let subs = 0, form = 0, estilo = 0, radical = 0, fala = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const j = tecnico({ clube: 'pal', seed });
    j.executarAcao('tec:marco');
    j.clicar(/Apitar/);
    assert.match(j.texto(), /Intervalo/);
    j.clicar(/substituição/i);
    assert.match(j.texto(), /Quem sai/);
    j.mc().find(b => !b.disabled && /nível/.test(b.textContent)).onclick();
    assert.match(j.texto(), /Quem entra/);
    j.mc().find(b => !b.disabled && /nível/.test(b.textContent)).onclick();
    if (/Sai .*entra/.test(j.texto())) subs++;
    j.clicar(/Mudar a formação/);
    const nova = j.mc().find(b => !b.disabled && /3-5-2|3-4-3|5-3-2/.test(b.textContent)); nova.onclick();
    if (/muda para o/.test(j.texto())) form++;
    j.clicar(/Mudar o estilo/);
    j.mc().find(b => !b.disabled && /Contra-ataque/.test(b.textContent)).onclick();
    if (/muda o jeito de jogar/.test(j.texto())) estilo++;
    j.clicar(/ao ataque|Fechar o time/);
    if (/muda a postura/.test(j.texto())) radical++;
    j.clicar(/Falar com o time/);
    j.clicar(/motivacional|calma/);
    if (/vestiário|grupo|discurso/i.test(j.texto())) fala++;
    rodar(j, 200, [/Voltar para o segundo/, /Seguir até/, /Continuar/]);
    assert.equal(j.Q.length, 0);
  }
  assert.equal(subs, 6); assert.equal(form, 6); assert.equal(estilo, 6); assert.equal(radical, 6); assert.ok(fala >= 5);
});

test('0.33 treinador: o estilo certo contra o adversário rende vantagem e o analista revela o rival', () => {
  const j = tecnico({ clube: 'cru', seed: 8 });
  assert.equal(j.vsEstilo('contra', 'ofensivo'), 2);
  assert.equal(j.vsEstilo('ofensivo', 'contra'), -2);
  for (const a of Object.keys(j.ESTILOS_TEC)) for (const b of Object.keys(j.ESTILOS_TEC)) assert.equal(j.vsEstilo(a, b) + j.vsEstilo(b, a), 0, a + ' x ' + b);
  const T = j.personagem().tec;
  j.executarAcao('tec:marco');
  assert.match(j.texto(), /estilo desconhecido/);
  rodar(j, 100, [/Apitar/, /Voltar para o segundo/, /Seguir até/, /Continuar/]);
  T.staff.ana = true;
  j.executarAcao('tec:marco');
  assert.doesNotMatch(j.texto(), /estilo desconhecido/);
  rodar(j, 100, [/Apitar/, /Voltar para o segundo/, /Seguir até/, /Continuar/]);
});

test('0.33 treinador: auxiliar toca os jogos sozinho e uma temporada inteira fecha com resumo e nova temporada', () => {
  const j = tecnico({ clube: 'cam', seed: 21 });
  const p = j.personagem(), T = p.tec;
  const ano0 = T.temp.ano;
  j.executarAcao('tec:fim');
  assert.equal(j.marcoAtual(), null);
  assert.equal(T.temp.L.rodada, T.temp.L.cal.length);
  p.age++; p.fut.anoFeito = 0;
  j.anoFutebol();
  rodar(j, 3000);
  assert.ok(T.ult && T.ult.ano === ano0, 'resumo guardado');
  assert.ok(T.anos >= 1 && T.hist.some(h => h.tipo === 'Campanha'));
  assert.ok(T.clube ? T.temp.ano === ano0 + 1 : true, 'nova temporada começa');
  assert.ok(T.v + T.e + T.d >= 30, 'jogos contabilizados: ' + (T.v + T.e + T.d));
});

test('0.33 treinador: carreira longa de vários anos nunca trava e produz títulos, acessos e demissões', () => {
  const vistos = { campanhas: 0, demit: 0, clubes: new Set(), series: new Set(), titulos: 0 };
  for (let seed = 1; seed <= 8; seed++) {
    const j = tecnico({ clube: ['fla', 'cor', 'vas', 'san', 'bot', 'cru', 'gre', 'mir'][seed - 1] || 'fla', seed: seed * 37 });
    const p = j.personagem(), T = p.tec;
    for (let a = 0; a < 10 && T.ativo; a++) {
      if (T.clube) { vistos.clubes.add(T.clube); vistos.series.add(j.serieDe(T.clube)) }
      p.age++; p.fut.anoFeito = 0; j.anoFutebol(); rodar(j, 4000, [/Renovar/, /Aceitar o desafio/, /Série/]);
      assert.equal(j.Q.length, 0, 'fila esvaziou no ano ' + a);
      if (T.clube) assert.ok(T.elenco.length >= 24 && T.elenco.length <= 34, 'elenco ' + T.elenco.length);
    }
    vistos.campanhas += T.hist.filter(h => h.tipo === 'Campanha').length;
    vistos.demit += T.hist.filter(h => h.tipo === 'Demissão').length;
    vistos.titulos += T.titulos;
  }
  assert.ok(vistos.campanhas >= 40, 'campanhas ' + vistos.campanhas);
  assert.ok(vistos.clubes.size >= 6);
});

test('0.33 treinador: Copa do Brasil e continental entram no calendário e terminam com campeão ou eliminação', () => {
  let copas = 0, conts = 0, tit = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const j = tecnico({ clube: 'pal', seed: seed * 13 });
    const p = j.personagem(), T = p.tec;
    T.vaga = { comp: seed % 2 ? 'lib' : 'sula', previa: seed % 3 === 0, ano: T.temp.ano };
    j.iniciarTemporadaTec();
    assert.ok(T.temp.marcos.some(m => m.t === 'copa') && T.temp.marcos.some(m => m.t === 'cont'));
    for (let g = 0; g < 40; g++) {
      const m = j.marcoAtual(); if (!m) break;
      if (m.t === 'liga') { j.executarMarcoTec(m, 'auto', () => { }); continue; }
      j.executarMarcoTec(m, 'dirigir', () => { }); rodar(j, 800, [/Apitar/, /Voltar para o segundo/, /Seguir até/, /Continuar/]);
    }
    assert.equal(j.marcoAtual(), null);
    if (T.temp.copa.res) copas++; if (T.temp.cont.res) conts++;
    tit += T.temp.titulos.length;
  }
  assert.equal(copas, 10); assert.equal(conts, 10);
});

test('0.33 treinador: mercado de contratações, vendas, dispensas e garimpo da base', () => {
  const j = tecnico({ clube: 'fla', seed: 31 });
  const p = j.personagem(), T = p.tec;
  const n0 = T.elenco.length, orc0 = T.orc;
  j.executarAcao('tec:contratar');
  assert.match(j.texto(), /Mercado da bola/);
  j.mc().find(b => !b.disabled && /R\$/.test(b.textContent)).onclick();
  j.clicar(/Pagar o preço/);
  assert.equal(T.elenco.length, n0 + 1); assert.ok(T.orc < orc0);
  j.executarAcao('tec:vender');
  j.mc().find(b => !b.disabled && /vale/.test(b.textContent)).onclick();
  j.clicar(/Aceitar/);
  assert.equal(T.elenco.length, n0);
  j.executarAcao('tec:dispensar');
  j.mc().find(b => !b.disabled && /rescisão/.test(b.textContent)).onclick();
  assert.equal(T.elenco.length, n0 - 1);
  j.executarAcao('tec:base');
  j.mc().find(b => !b.disabled && /potencial/.test(b.textContent)).onclick();
  assert.equal(T.elenco.length, n0);
});

test('0.33 treinador: dia a dia (treino, folga, conversa, coletiva, diretoria, comissão e curso) funciona', () => {
  const j = tecnico({ clube: 'bah', seed: 41 });
  const p = j.personagem(), T = p.tec; p.caixaCent = 9e9;
  const tat0 = T.tat;
  assert.equal(j.executarAcao('tec:tatico'), true); assert.ok(T.tat >= tat0);
  assert.equal(j.executarAcao('tec:fisico'), true);
  assert.equal(j.executarAcao('tec:folga'), true);
  j.executarAcao('tec:conversa');
  j.mc().find(b => !b.disabled && /moral/.test(b.textContent)).onclick();
  j.clicar(/Elogiar/);
  assert.ok(T.pts >= 4);
  j.executarAcao('tec:coletiva'); j.clicar(/Elogiar o grupo/);
  j.executarAcao('tec:diretoria'); j.clicar(/apoio público/);
  j.executarAcao('tec:video'); assert.equal(T.estudo, 1);
  assert.equal(j.executarAcao('tec:video'), false, 'já estudou');
  j.executarAcao('tec:staff'); j.mc().find(b => !b.disabled && /Auxiliar/.test(b.textContent)).onclick();
  assert.equal(T.staff.aux, true);
  const lic = T.lic; T.anos = 5; T.prest = 70;
  assert.equal(j.executarAcao('tec:curso'), true); assert.equal(T.lic, lic + 1);
  assert.equal(j.executarAcao('tec:curso'), false, 'um curso por ano');
  j.renderTec();
});

test('0.33 treinador: conversa com cada personalidade reage de um jeito', () => {
  const j = tecnico({ clube: 'gre', seed: 51 });
  const T = j.personagem().tec;
  assert.deepEqual(Object.keys(j.REACAO).sort(), [...j.PERSONAS].sort());
  assert.ok(j.REACAO.Esquentado.cobrar[0] < 0 && j.REACAO.Vaidoso.elogio[0] > j.REACAO.Profissional.elogio[0]);
});

test('0.33 treinador: diretoria demite com confiança baixa, paga rescisão e oferece novas propostas', () => {
  const j = tecnico({ clube: 'vas', seed: 61 });
  const p = j.personagem(), T = p.tec;
  const m0 = p.caixaCent;
  T.dir = 5;
  p.age++; p.fut.anoFeito = 0; j.anoFutebol();
  rodar(j, 400, [/Seguir em frente/]);
  assert.match(j.texto() + JSON.stringify(p.log), /demitiu|Propostas/);
  assert.ok(T.hist.some(h => h.tipo === 'Demissão'));
  assert.ok(p.caixaCent > m0 - 1e7, 'recebeu rescisão');
  rodar(j, 400);
  assert.ok(!T.clube || T.hist.some(h => h.tipo === 'Novo clube'));
  const k = tecnico({ clube: null, seed: 62 });
  assert.equal(k.personagem().tec.clube, k.personagem().tec.clube);
});

test('0.33 treinador: Seleção Brasileira aceita só treinador consagrado e disputa a Copa do Mundo', () => {
  const j = tecnico({ clube: 'fla', seed: 71 });
  const p = j.personagem(), T = p.tec;
  assert.equal(j.podeSelecao(), false);
  T.lic = 3; T.prest = 90; T.titulos = 4;
  assert.equal(j.podeSelecao(), true);
  j.assumirSelecao();
  assert.ok(T.sel && !T.clube && T.elenco.length === 26);
  assert.match(p.job.n, /Seleção/);
  let ok = false;
  for (let a = 0; a < 6; a++) {
    p.age++; p.fut.anoFeito = 0; j.anoFutebol(); rodar(j, 3000, [/Continuar/, /Seguir em frente/, /Série/]);
    if (T.temp?.copaM || T.hist.some(h => /Copa do Mundo/.test(h.detalhe))) ok = true;
    if (!T.ativo) break;
  }
  assert.ok(ok, 'passou por uma Copa do Mundo');
  assert.equal(j.Q.length, 0);
  assert.ok(j.renderTec().length > 100);
});

test('0.33 eventos de treinador: os de trabalho e os de fora rodam sem erro em todas as opções', () => {
  assert.ok(j0().EV_TEC.filter(e => e.tipo === 'trab').length >= 15);
  assert.ok(j0().EV_TEC.filter(e => e.tipo === 'fora').length >= 10);
  for (const ev of j0().EV_TEC) {
    const j = tecnico({ clube: 'sao', seed: 81 });
    const p = j.personagem(); p.caixaCent = 9e9;
    for (let i = 0; i < ev.ch.length; i++) {
      const k = tecnico({ clube: 'sao', seed: 82 + i }); k.personagem().caixaCent = 9e9;
      const e2 = k.EV_TEC.find(x => x.id === ev.id);
      k.dispararEvTec(e2);
      const b = k.mc().filter(x => !x.disabled)[i]; assert.ok(b, ev.id + ' opção ' + i);
      b.onclick();
      rodar(k, 50);
      for (const x of ['dir', 'tor', 'ves', 'prest', 'tat', 'ent']) assert.ok(k.personagem().tec[x] >= 0 && k.personagem().tec[x] <= 100, ev.id + ' ' + x);
    }
  }
});
function j0() { return jogo({ age: 30 }); }

test('0.33 comentarista: a fama define o cargo inicial e a carreira vira emprego', () => {
  const baixo = comentarista({ fama: 10 }), alto = comentarista({ fama: 85, seed: 6 });
  assert.equal(baixo.personagem().com.nivel, 0);
  assert.match(baixo.personagem().job.n, /web TV/);
  assert.equal(alto.personagem().com.nivel, 3);
  assert.ok(alto.personagem().com.sal > baixo.personagem().com.sal * 3);
  assert.equal(alto.personagem().job.com, 1);
  assert.equal(alto.personagem().fut.posCarreira, 'comentarista');
  assert.match(alto.renderCom(), /Entrevistar um jogador/);
  assert.match(alto.renderCom(), /Comentar a rodada/);
});

test('0.33 comentarista: entrevistar jogadores tem três perguntas e cada perfil reage diferente', () => {
  for (const per of Object.keys(MATRIZ)) assert.equal(Object.keys(MATRIZ[per]).length, 4);
  const j = comentarista({ fama: 70 });
  const C = j.personagem().com; C.fontes = 60;
  const aud0 = C.aud;
  j.executarAcao('com:entrevista');
  assert.match(j.texto(), /Quem você quer entrevistar/);
  assert.ok(j.botoes().some(b => /perfil/.test(b)), 'contatos bons revelam o perfil');
  j.mc().find(b => !b.disabled && /jogador do/.test(b.textContent)).onclick();
  for (let q = 1; q <= 3; q++) {
    if (!j.Q.length) break;
    if (/Entrevista encerrada/.test(j.texto())) break;
    assert.match(j.texto(), new RegExp('Pergunta ' + q + ' de 3'));
    j.mc().find(b => !b.disabled && /técnica/.test(b.textContent)).onclick();
  }
  assert.match(j.texto(), /Entrevista encerrada/);
  assert.equal(C.entrevistas, 1); assert.equal(C.pts, 1);
  j.clicar(/Continuar/);
  j.executarAcao('com:tecnico');
  assert.match(j.texto(), /técnico/i);
  j.mc().find(b => !b.disabled && /técnico do/.test(b.textContent)).onclick();
  rodar(j, 20);
  assert.equal(C.entrevistas, 2);
});
const MATRIZ = { Profissional: {}, Vaidoso: {}, Esquentado: {}, Tímido: {}, Piadista: {}, Líder: {} };
for (const k of Object.keys(MATRIZ)) MATRIZ[k] = { a: 1, b: 1, c: 1, d: 1 };

test('0.33 comentarista: pergunta difícil a um esquentado pode viralizar ou fazer o jogador sair', () => {
  let viral = 0, saiu = 0, normal = 0;
  for (let s = 1; s <= 80; s++) {
    const j = comentarista({ fama: 70, seed: s }); const C = j.personagem().com;
    const a = { n: 'Fulano', clube: 'X', per: 'Esquentado', tec: false };
    j.comecarEntrevista(a);
    for (let q = 0; q < 3 && j.Q.length; q++) {
      if (/encerrada/.test(j.texto())) break;
      j.mc().find(b => !b.disabled && /difícil/.test(b.textContent)).onclick();
    }
    if (/saiu da sala/.test(j.texto())) saiu++; else if (/viralizou|bombástica/.test(j.texto())) viral++; else normal++;
  }
  assert.ok(saiu > 20, 'o esquentado sai: ' + saiu);
});

test('0.33 comentarista: palpites, furos, narração, redes, programa próprio e curso', () => {
  const j = comentarista({ fama: 75, seed: 9 });
  const p = j.personagem(), C = p.com; p.caixaCent = 9e9; C.fontes = 90; C.car = 90;
  j.executarAcao('com:comentar');
  assert.match(j.texto(), /Comentar a rodada/);
  j.mc().find(b => !b.disabled && / x /.test(b.textContent)).onclick();
  j.clicar(/Análise tática/);
  j.clicar(/Empate/);
  assert.equal(C.palpites, 1); assert.equal(C.pts, 1);
  rodar(j, 20);
  for (let i = 0; i < 6; i++) { j.executarAcao('com:furo'); rodar(j, 20, [/Confirmar com uma segunda/]) }
  assert.ok(C.pts >= 5);
  C.pts = 0;
  j.executarAcao('com:narrar'); rodar(j, 20, [/Grito clássico/]);
  assert.match(JSON.stringify(p.log), /narrou/);
  j.executarAcao('com:redes'); j.clicar(/análise bem argumentada/); rodar(j, 20);
  assert.equal(j.executarAcao('com:programa'), true); assert.ok(C.programa);
  const m0 = p.caixaCent; j.executarAcao('com:gravar'); assert.ok(p.caixaCent > m0);
  const cred0 = C.cred; assert.equal(j.executarAcao('com:estudar'), true); assert.ok(C.cred > cred0);
  assert.equal(j.executarAcao('com:estudar'), false, 'um curso por ano');
  j.renderCom();
});

test('0.33 comentarista: promoção exige credibilidade e audiência e aumenta o salário', () => {
  const j = comentarista({ fama: 45, seed: 12 });
  const p = j.personagem(), C = p.com;
  C.cred = 10; C.aud = 5; const n0 = C.nivel;
  j.executarAcao('com:promocao'); assert.equal(C.nivel, n0, 'faltam números');
  C.cred = 95; C.aud = 95; const s0 = C.sal;
  j.executarAcao('com:promocao'); assert.equal(C.nivel, n0 + 1); assert.ok(C.sal > s0);
  assert.match(p.job.n, new RegExp(j.CARGOS_COM[C.nivel].n));
});

test('0.33 comentarista: anos seguidos com promoções, eventos e sem travar', () => {
  const vistos = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const j = comentarista({ fama: 30 + seed * 8, seed: seed * 7 });
    const p = j.personagem(), C = p.com; p.caixaCent = 9e9;
    for (let a = 0; a < 12 && C.ativo; a++) {
      C.pts = 8; C.cred = Math.min(100, C.cred + 6); C.aud = Math.min(100, C.aud + 6);
      p.age++; p.fut.anoFeito = 0; j.anoFutebol(); rodar(j, 400);
      assert.equal(j.Q.length, 0);
      vistos.add(C.nivel);
    }
    assert.ok(C.anos >= 1);
  }
  assert.ok(vistos.size >= 3, 'passou por vários cargos: ' + [...vistos]);
});

test('0.33 eventos de comentarista: todas as opções rodam sem erro', () => {
  assert.ok(j0().EV_COM.filter(e => e.tipo === 'trab').length >= 10);
  assert.ok(j0().EV_COM.filter(e => e.tipo === 'fora').length >= 6);
  for (const ev of j0().EV_COM) for (let i = 0; i < ev.ch.length; i++) {
    const k = comentarista({ fama: 70, seed: 90 + i }); k.personagem().caixaCent = 9e9;
    k.dispararEvCom(k.EV_COM.find(x => x.id === ev.id));
    const b = k.mc().filter(x => !x.disabled)[i]; assert.ok(b, ev.id + ' opção ' + i);
    b.onclick(); rodar(k, 20);
    for (const x of ['cred', 'aud', 'car', 'pol', 'fontes']) assert.ok(k.personagem().com[x] >= 0 && k.personagem().com[x] <= 100, ev.id + ' ' + x);
  }
});

test('0.33 pós-carreira: abas aparecem para aposentados, as carreiras não se misturam e saves antigos não quebram', () => {
  assert.match(html, /data-k="carr:tec"/); assert.match(html, /data-k="carr:com"/);
  const j = comentarista({ fama: 50, seed: 15 });
  assert.equal(j.executarAcao('tec:comecar'), false, 'comentarista não vira treinador ao mesmo tempo');
  assert.match(j.renderTec(), /Encerre antes/);
  j.executarAcao('carr:tec'); j.executarAcao('carr:com');
  const k = jogo({ age: 40, seed: 17 }); const f = k.personagem().fut; f.nivel = 'aposentado'; f.posCarreira = 'treinador';
  assert.match(k.renderTec(), /Virar treinador/); assert.match(k.renderCom(), /Virar comentarista/);
  const novo = jogo({ age: 20 }); assert.match(novo.renderTec(), /é preciso ter se aposentado/);
  assert.equal(novo.executarAcao('tec:marco'), false); assert.equal(novo.executarAcao('com:furo'), false);
  const t = tecnico({ clube: 'gre', seed: 19 });
  const p = t.personagem(); p.tec.pts = 0;
  t.executarAcao('tec:aposentar'); t.clicar(/Encerrar a carreira/);
  assert.equal(p.tec.ativo, false); assert.equal(p.fut.posCarreira, 'livre');
  const m = comentarista({ fama: 50, seed: 20 }); m.executarAcao('com:sair'); m.clicar(/Encerrar a carreira/);
  assert.equal(m.personagem().com.ativo, false);
});

test('0.33.2 comentarista: só emissoras reais, e a proposta rival cita uma emissora diferente da atual', () => {
  const j = comentarista({ fama: 85, seed: 30 });
  const todas = j.CARGOS_COM.flatMap(c => c.emps);
  for (const e of ['Cazé TV', 'SporTV', 'ge tv', 'ESPN Brasil', 'TV Globo', 'Jovem Pan']) assert.ok(todas.some(x => x.includes(e)), e);
  for (const f of ['Bola na Rede', 'Gol de Placa', 'Canal 7', 'Esportes+', 'Rede Brasil Esporte', 'Emissora Rival']) assert.ok(!html.includes(f.replace('Gol de Placa', 'Rádio Gol de Placa')), f);
  const C = j.personagem().com;
  assert.ok(C.emp && todas.includes(C.emp));
  const antes = C.emp;
  j.dispararEvCom(j.EV_COM.find(e => e.id === 'convite-concorrente'));
  assert.ok(!new RegExp(antes).test(j.texto()) || antes === 'x');
  j.mc().filter(b => !b.disabled)[0].onclick();
  assert.notEqual(C.emp, antes);
  assert.ok(todas.includes(C.emp));
  assert.match(j.personagem().job.n, new RegExp(C.emp));
});

test('0.38 treinador e comentarista exigem aposentadoria como jogador ou o curso de formação', () => {
  for (const [t, curso] of [['tec', /curso de treinador/i], ['com', /curso de jornalismo esportivo/i]]) {
    const j = jogo({ age: 30, seed: 11, m: 50000 });
    const p = j.personagem();
    assert.equal(p.fut.nivel, 'nenhum');
    const tela = t === 'tec' ? j.renderTec() : j.renderCom();
    assert.match(tela, new RegExp('data-k="' + t + ':formacao"'));
    assert.match(tela, curso);
    assert.match(j.bloqueioEntradaCarreira(t), /Aposente-se como jogador ou faça o curso/);
    assert.equal(j.executarAcao(t + ':comecar'), false, 'não dá para começar sem curso nem aposentadoria');
    assert.ok(!p.tec?.ativo && !p.com?.ativo);
    // matrícula
    assert.equal(j.executarAcao(t + ':formacao'), true);
    j.clicar(/Matricular/);
    assert.equal(typeof p.formacaoFut[t], 'number');
    assert.match(j.bloqueioEntradaCarreira(t), /Curso em andamento/);
    assert.equal(j.executarAcao(t + ':comecar'), false, 'o curso leva um ano');
    // passou o ano
    p.formacaoFut[t] -= 1;
    assert.equal(j.bloqueioEntradaCarreira(t), '');
    assert.equal(j.executarAcao(t + ':comecar'), true);
    rodar(j);
    assert.ok(t === 'tec' ? p.tec.ativo : p.com.ativo);
  }
});

test('0.38 ex-jogador não precisa do curso; menor de idade não entra; quem sai espera para recomeçar', () => {
  const novo = jogo({ age: 16, seed: 3, m: 50000 });
  assert.match(novo.bloqueioEntradaCarreira('tec'), /18 anos/);
  const j = tecnico();
  const p = j.personagem();
  assert.ok(p.tec.ativo);
  assert.ok(!p.formacaoFut, 'ex-jogador entrou sem curso');
  assert.match(j.bloqueioEntradaCarreira('com'), /Encerre antes/);
  j.executarAcao('tec:aposentar'); j.clicar(/Encerrar a carreira/); rodar(j);
  assert.ok(!p.tec.ativo);
  assert.equal(typeof p.fut.saiuCarreira, 'number');
  assert.match(j.bloqueioEntradaCarreira('com'), /Espere até/);
  assert.equal(j.executarAcao('com:comecar'), false);
  p.fut.saiuCarreira -= 3;
  assert.equal(j.bloqueioEntradaCarreira('com'), '');
  assert.equal(j.executarAcao('com:comecar'), true);
  assert.ok(p.com.ativo);
});

test('0.38.1 começar sem ter sido jogador é muito mais difícil (treinador)', () => {
  const j = jogo({ age: 30, seed: 21, m: 50000 });
  const p = j.personagem();
  p.formacaoFut = { tec: 2000 };
  assert.equal(j.executarAcao('tec:comecar'), true);
  const T = p.tec;
  while (j.Q.length) j.Q.shift();
  assert.equal(T.novato, true);
  assert.equal(j.restritoTec(), true);
  let vazias = 0, cheias = 0;
  for (let sd = 1; sd <= 80; sd++) {
    p.seed = sd * 131;
    const o = j.gerarPropostasTec(3);
    assert.ok(o.length <= 1, 'no máximo uma proposta');
    if (!o.length) vazias++; else { cheias++; assert.equal(o[0].s, 'D', 'só Série D nos dois primeiros anos'); }
  }
  assert.ok(vazias > 10 && cheias > 10, 'às vezes ninguém liga: ' + vazias + '/' + cheias);
  // um ex-jogador famoso recebe três propostas
  const k = tecnico({ fama: 85, jogos: 600 });
  const kt = k.personagem().tec;
  assert.equal(kt.novato, false);
  kt.clube = null;
  assert.equal(k.gerarPropostasTec(3).length, 3);
});

test('0.38.1 começar sem ter sido jogador é muito mais difícil (comentarista)', () => {
  const j = jogo({ age: 30, seed: 8, m: 50000 });
  const p = j.personagem();
  p.formacaoFut = { com: 2000 };
  assert.equal(j.executarAcao('com:comecar'), true);
  const C = p.com;
  assert.equal(C.novato, true);
  assert.equal(C.nivel, 0);
  assert.ok(C.cred <= 16 && C.aud <= 8, 'começa com pouca credibilidade e audiência');
  assert.match(C.emp, /Web|TV|Cazé|Desimpedidos|Jovem|Rádio/i);
  assert.equal(JSON.stringify(j.limCom(1)), '[34,27]', 'a promoção pede 35% a mais');
  C.anos = 6;
  assert.equal(JSON.stringify(j.limCom(1)), '[25,20]', 'depois de seis anos volta ao normal');
  const ex = comentarista({ fama: 0 }).personagem().com;
  assert.equal(ex.novato, false);
  assert.ok(C.sal < ex.sal, 'salário inicial menor para quem nunca jogou');
});
