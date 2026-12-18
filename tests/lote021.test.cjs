const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 21, g = 'F', m = 50000, cls = 1, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,ACTS,CARR,die,explicarMorte,patrimonio,bloqueioTempo,gastarTempo,year,
      FES,novaFe,converterFe,anoFe,eventoFe,eventoIntolerancia,marcosFe,menuMudarFe,religiosa,
      DROGAS,vic,experimentar,anoVicios,pararDeUsar,overdose,recaida,riscoRecaida,buscarAjuda,menuUsar,menuParar,ofertaVicio,emTratamento,
      RAMOS,fundarNegocio,anoNegocio,negocioAcoes,valorNegocio,corrigirCaixaNegocio,falencia,sortearCrise,CRISES_NEG,
      ATIP,TERAPIAS,EVENTOS_ATIP,rolarAtipia,confirmarDx,suspeitaAutismo,anoAtipicos,pedirBpc,menuEscola,menuTerapias,menuCuidados,filhosAtip,cargaCuidado,atualizarCansaco,redeApoio,tetoAno,tetoDia,cansaco,rendaPerCapita,eventoAtip,
      gravidezAdolescenteEu,gravidezAdolescenteEle,decisaoGravidezEu,nascerGestacoes,anoGravidezAdolescente,pausarEscola,retomarEscola,reacaoFamiliaGravidez,
      acoes021,ficha021,migrar021,anoLote021,executarAcao,renderSheet:()=>0,render,sheetAbrir:k=>{sheet=k}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [{ n: 'Mae Souza', a: age + 28, g: 'F', cor: 'Parda', rel: 70, vivo: true, papel: 'Mãe' }], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0,
    fe: { id: 'catolica', origem: 'catolica', fervor: 60, com: 60, conv: [], intol: 0, freq: 0 }, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return api;
}
// escolhe a opção i da primeira janela aberta
const escolher = (j, i = 0) => { const q = j.Q.shift(); return q.ch[i][1](); };
const drenar = j => { let n = 0; while (j.Q.length && n++ < 300) { const q = j.Q.shift(); const k = q.ch.findIndex(c => !(typeof c[2] === 'function' ? c[2]() : c[2])); q.ch[k < 0 ? 0 : k][1](); } };
const acao = (j, k) => j.ACTS().concat(j.CARR()).find(x => x.k === k);
let seqFilho = 0;
const filho = (extra = {}) => ({ id: 'npc-t' + (++seqFilho), n: 'Davi Souza', g: 'M', a: 5, rel: 80, confianca: 70, romance: 0, vivo: true, papel: 'Filho', mora: true, historico: [], contato: null, disponivel: true, personalidade: 'Carinhoso(a)', interesses: ['Música', 'Futebol'], aparencia: 60, origem: 'Brasil', status: 'Solteiro(a)', conflito: false, nasc: null, saude: 90, vinculo: 'Filho(a)', ...extra });

test('há onze caminhos de fé e o sorteio muda conforme a região', () => {
  const j = jogo();
  for (const k of ['catolica', 'evangelica', 'espirita', 'umbanda', 'candomble', 'judaica', 'islamica', 'budista', 'ateismo', 'agnosticismo', 'outras']) assert.ok(j.FES[k], k);
  const conta = (reg, uf, cls = 1, n = 4000) => { const c = {}; for (let i = 0; i < n; i++) { const f = j.novaFe(reg, uf, cls); c[f.id] = (c[f.id] || 0) + 1; } return c; };
  const sp = conta('SE', 'São Paulo'), ba = conta('NE', 'Bahia'), norte = conta('N', 'Pará');
  assert.ok(sp.catolica > sp.evangelica && sp.evangelica > 400, 'católica maior, evangélica forte');
  assert.ok((ba.candomble || 0) > (sp.candomble || 0) * 2, 'candomblé é bem mais comum na Bahia');
  assert.ok(norte.evangelica / 4000 > sp.evangelica / 4000, 'o Norte é mais evangélico');
  assert.ok((sp.ateismo || 0) + (sp.agnosticismo || 0) > 100, 'há ateus e agnósticos');
});

test('converter de fé registra o caminho, respeita a escolha e tem reação da família', () => {
  const j = jogo({ age: 22 }), p = j.personagem();
  const r = j.converterFe('umbanda', 'escolha');
  assert.equal(p.fe.id, 'umbanda');
  assert.equal(p.fe.origem, 'catolica');
  assert.equal(p.fe.conv.length, 1);
  assert.match(r[0], /direito|liberdade/);
  const ateu = jogo({ age: 22 });
  ateu.converterFe('ateismo', 'escolha');
  assert.equal(ateu.personagem().fe.com, 0);
  assert.equal(ateu.religiosa(), false);
  assert.equal(ateu.converterFe('ateismo'), '');
});

test('fé na infância: marcos da criação e vínculo com a comunidade', () => {
  const j = jogo({ age: 8 }), p = j.personagem();
  j.anoFe();
  assert.match(p.log.at(-1).l.at(-1)[0], /Primeira Eucaristia/);
  const jz = jogo({ age: 12, extra: { fe: { id: 'judaica', origem: 'judaica', fervor: 60, com: 50, conv: [], intol: 0, freq: 0 } } });
  jz.anoFe();
  jz.personagem().age = 12; jz.anoFe();
  assert.ok(jz.personagem().log.some(l => l.l.some(([t]) => /Bat Mitzvá/.test(t))));
  // sem frequentar, o vínculo cai; frequentando, cresce
  const a = jogo({ age: 30 }), b = jogo({ age: 30 });
  a.personagem().fe.com = 50; b.personagem().fe.com = 50;
  b.ACTS().find(x => x.k === 'fe:ir').fn();
  assert.equal(b.personagem().fe.freq, 1);
  for (const x of [a, b]) x.anoFe();
  assert.ok(b.personagem().fe.com > a.personagem().fe.com);
});

test('intolerância religiosa afeta as minorias, com saídas respeitosas e denúncia como crime', () => {
  const j = jogo({ age: 20, extra: { fe: { id: 'candomble', origem: 'candomble', fervor: 70, com: 60, conv: [], intol: 0, freq: 0 } } });
  assert.equal(j.eventoIntolerancia(), true);
  const q = j.Q[0];
  assert.match(q.t, /Preconceito religioso/);
  assert.match(q.ch[0][0], /intolerância religiosa é crime/);
  assert.equal(q.ch.length, 4);
  escolher(j, 3);
  assert.equal(j.personagem().fe.intol, 1);
  // todas as fés têm pelo menos um relato de preconceito, e a maioria católica não é alvo de crime
  for (const k of ['umbanda', 'judaica', 'islamica', 'budista', 'espirita', 'ateismo', 'agnosticismo', 'evangelica', 'outras']) {
    const x = jogo({ age: 20, extra: { fe: { id: k, origem: k, fervor: 50, com: 50, conv: [], intol: 0, freq: 0 } } });
    assert.equal(x.eventoIntolerancia(), true, k);
  }
});

test('o evento de fé do ano abre uma escolha e a fé de quem não crê aparece como convivência', () => {
  let religioso = 0, ateu = 0;
  for (let s = 1; s <= 80; s++) {
    const j = jogo({ age: 25, seed: s * 7 });
    if (j.eventoFe()) religioso++;
    const a = jogo({ age: 25, seed: s * 7, extra: { fe: { id: 'agnosticismo', origem: 'agnosticismo', fervor: 0, com: 0, conv: [], intol: 0, freq: 0 } } });
    if (a.eventoFe()) { ateu++; assert.match(a.Q[0].t, /./); }
  }
  assert.ok(religioso > 5 && ateu > 3, `${religioso} ${ateu}`);
});

test('cada substância tem potencial de dependência, custo e dano próprios', () => {
  const j = jogo();
  const D = j.DROGAS;
  for (const k of ['alcool', 'tabaco', 'vape', 'maconha', 'cocaina', 'crack', 'sintetica']) assert.ok(D[k] && D[k].pot > 0 && D[k].custo > 0 && D[k].abst, k);
  assert.ok(D.crack.pot > D.cocaina.pot && D.cocaina.pot > D.alcool.pot && D.alcool.pot > D.maconha.pot);
  assert.ok(D.tabaco.pot > D.alcool.pot, 'a nicotina vicia mais que o álcool');
  assert.equal(D.alcool.leg, 1);
  assert.equal(D.crack.leg, 0);
  const media = id => { let t = 0; for (let s = 1; s <= 60; s++) { const x = jogo({ seed: s * 13 }); x.experimentar(id); for (let a = 0; a < 3; a++) x.anoVicios(); t += x.vic().d[id].dep; } return t / 60; };
  assert.ok(media('crack') > media('cocaina') && media('cocaina') > media('maconha'), 'a dependência vem mais rápido nas drogas mais pesadas');
});

test('experimentar não glamouriza e o uso regular cobra dinheiro, saúde, trabalho e relações', () => {
  const j = jogo({ extra: { job: { n: 'Auxiliar', sal: 3000, trilha: 'atendimento', nivel: 1 } } }), p = j.personagem();
  const r = j.experimentar('crack');
  assert.match(r[0], /risco de dependência muito alto/);
  assert.equal(j.vic().d.crack.uso, 'ocasional');
  Object.assign(j.vic().d.crack, { uso: 'regular', dep: 70 });
  p.desempenho = 80;
  const antes = { m: p.m, sau: p.s.sau, des: p.desempenho, rel: p.pais[0].rel };
  j.anoVicios();
  assert.ok(p.m < antes.m, 'gasto com a droga');
  assert.ok(p.s.sau < antes.sau, 'dano à saúde');
  assert.ok(p.desempenho < antes.des, 'desempenho no trabalho cai');
  assert.ok(p.livro.some(x => /Gasto com crack/.test(x.motivo)));
});

test('parar de usar: a abstinência cobra um preço e o CAPS aumenta a chance', () => {
  const taxa = metodo => { let ok = 0; for (let s = 1; s <= 200; s++) { const j = jogo({ seed: s * 31 }); Object.assign(j.vic().d, { cocaina: { uso: 'regular', dep: 60, limpo: 0, rec: 0, ini: 2026, anos: 2 } }); const r = j.pararDeUsar('cocaina', metodo); if (j.vic().d.cocaina.uso === 'nao') ok++; assert.ok(r[0].length > 10); } return ok / 200; };
  const so = taxa('sozinho'), caps = taxa('caps'), clinica = taxa('clinica');
  assert.ok(caps > so + .1 && clinica >= caps - .05, `${so} ${caps} ${clinica}`);
  const j = jogo(), p = j.personagem();
  Object.assign(j.vic().d, { alcool: { uso: 'regular', dep: 60, limpo: 0, rec: 0, ini: 2026, anos: 2 } });
  const sau = p.s.sau;
  j.pararDeUsar('alcool', 'sozinho');
  assert.ok(p.s.sau < sau, 'abstinência tira saúde');
  assert.ok(j.cansaco() >= 25, 'e deixa a pessoa esgotada');
  assert.ok(j.tetoAno() < 12);
});

test('recaída é um ponto de decisão e pedir ajuda protege', () => {
  let achou = false;
  for (let s = 1; s <= 400 && !achou; s++) {
    const j = jogo({ seed: s * 17 });
    Object.assign(j.vic().d, { maconha: { uso: 'nao', dep: 40, limpo: 1, rec: 0, ini: 2024, anos: 3 } });
    j.anoVicios();
    if (j.Q.length && /Recaída/.test(j.Q[0].t)) {
      achou = true;
      const q = j.Q[0];
      assert.equal(q.ch.length, 2);
      escolher(j, 0);
      assert.equal(j.vic().d.maconha.uso, 'nao');
      assert.equal(j.vic().d.maconha.rec, 1);
      assert.ok(j.emTratamento());
    }
  }
  assert.ok(achou, 'a recaída precisa acontecer em alguma vida');
  const j = jogo({ seed: 5 });
  Object.assign(j.vic().d, { alcool: { uso: 'nao', dep: 50, limpo: 1, rec: 0, ini: 2020, anos: 6 } });
  const sem = j.riscoRecaida(j.vic().d.alcool);
  j.buscarAjuda(); escolher(j, 0);
  assert.ok(j.riscoRecaida(j.vic().d.alcool) < sem);
});

test('overdose existe nas drogas pesadas, pode matar e a explicação não glamouriza', () => {
  let sobreviveu = false, morreu = null;
  for (let s = 1; s <= 600 && !(sobreviveu && morreu); s++) {
    const j = jogo({ seed: s * 11, m: 900000 });
    Object.assign(j.vic().d, { crack: { uso: 'regular', dep: 95, limpo: 0, rec: 0, ini: 2020, anos: 6 } });
    j.personagem().s.sau = 100;
    j.anoVicios();
    const p = j.personagem();
    if (j.vic().od > 0 && p.vivo) { sobreviveu = true; assert.ok(j.Q.some(q => /aviso/.test(q.t))); }
    if (!p.vivo && /overdose/.test(p.morte.causa)) morreu = p;
  }
  assert.ok(sobreviveu, 'quem sobrevive recebe um encaminhamento');
  assert.ok(morreu, 'e há quem não sobreviva');
  assert.match(morreu.morte.porque, /CAPS AD/);
  assert.doesNotMatch(morreu.morte.porque, /barato|prazer|incrível/i);
  const al = jogo(); assert.equal(al.DROGAS.alcool.od <= .002, true);
  assert.equal(al.DROGAS.maconha.od, 0);
});

test('o menu de vícios existe só para adultos e não gasta ponto até a escolha', () => {
  const j = jogo({ age: 17 });
  assert.ok(!j.ACTS().some(x => x.k === 'm21:usar'), 'menor de idade não vê o menu');
  const a = jogo({ age: 30 }), p = a.personagem();
  const x = a.ACTS().find(z => z.k === 'm21:usar');
  assert.ok(x && x.ok);
  x.fn();
  assert.match(a.Q[0].t, /Álcool, tabaco e outras drogas/);
  assert.equal(p.tempo.gastoAno, 0, 'abrir o menu é grátis');
  assert.match(a.Q[0].ch[0][0], /Álcool · legal para maiores de 18/);
  assert.match(a.Q[0].ch[5][0], /Crack · ilegal/);
  escolher(a, 0);
  assert.equal(p.tempo.gastoAno, 1);
  assert.equal(a.vic().d.alcool.uso, 'ocasional');
  assert.ok(a.ACTS().some(z => z.k === 'm21:parar') && a.ACTS().some(z => z.k === 'm21:ajuda'));
});

test('adolescentes recebem ofertas de pressão do grupo, com saída segura', () => {
  let achou = false;
  for (let s = 1; s <= 120 && !achou; s++) {
    const j = jogo({ age: 15, seed: s * 19 });
    if (j.ofertaVicio()) { achou = true; assert.match(j.Q[0].t, /Pressão do grupo/); assert.match(j.Q[0].ch[2][0], /adulto de confiança/); }
  }
  assert.ok(achou);
});

test('treze ramos de negócio, com capital, financiamento e patrimônio integrados', () => {
  const j = jogo({ m: 900000, extra: { biz: null } }), p = j.personagem();
  const ids = Object.keys(j.RAMOS);
  assert.equal(ids.length, 13);
  for (const k of ['restaurante', 'loja', 'oficina', 'salao', 'agro', 'tec', 'obra', 'ecommerce']) assert.ok(ids.includes(k), k);
  for (const id of ids) {
    const x = jogo({ m: 900000, extra: { biz: null } }), pp = x.personagem();
    const pat = x.patrimonio(), cx = pp.m;
    const r = x.fundarNegocio(id, 1, false);
    assert.match(r[0], /abriu as portas/, id);
    assert.equal(pp.biz.ramo, id);
    assert.ok(cx - pp.m >= x.RAMOS[id].cap - 1, 'o capital sai do caixa');
    assert.ok(x.valorNegocio() > 0);
    assert.ok(Math.abs((x.patrimonio() - pat) / 100 - (x.valorNegocio() - x.RAMOS[id].cap)) < 2, 'o negócio entra no patrimônio');
  }
  // microcrédito: entrada de 20% e dívida do resto
  const r = j.fundarNegocio('padaria', 1, true);
  assert.equal(p.div.some(d => d.n === 'Microcrédito do negócio'), true);
  assert.ok(900000 - p.m < j.RAMOS.padaria.cap * .3);
  // só um negócio por vez e só adultos
  assert.equal(j.fundarNegocio('loja', 1, false), '');
  const menor = jogo({ age: 16, extra: { biz: null } });
  assert.equal(menor.fundarNegocio('loja', 1, false), '');
});

test('negócio: o ano fecha com lucro, retirada, prejuízo e juros do capital de giro', () => {
  let lucros = 0, prejuizos = 0;
  for (let s = 1; s <= 80; s++) {
    const j = jogo({ seed: s * 7, m: 900000, extra: { biz: null } }), p = j.personagem();
    j.fundarNegocio('restaurante', 1, false);
    const antes = p.m;
    const l = j.anoNegocio();
    j.Q.length = 0;
    if (l > 0) { lucros++; assert.ok(p.m > antes, 'a retirada vai para o seu caixa'); } else prejuizos++;
  }
  assert.ok(lucros > 40, `${lucros}/${prejuizos}`);
  // negócio sufocado: caixa negativo vira dívida e dois apertos seguidos levam à falência
  const j = jogo({ m: 100000, extra: { biz: null } }), p = j.personagem();
  j.fundarNegocio('lanchonete', .5, false);
  Object.assign(p.biz, { func: 6, cx: 0, rep: 5 });
  j.anoNegocio();
  assert.ok(p.div.some(d => d.n === 'Capital de giro do negócio'), 'dívida de capital de giro');
  assert.equal(p.biz.aperto >= 1, true);
  j.Q.length = 0;
  p.biz.cx = -1000; j.corrigirCaixaNegocio();
  assert.ok(j.Q.some(q => /não se sustenta/.test(q.t)));
  const dinheiro = p.m;
  escolher(j, 0);
  assert.equal(p.biz, null, 'falência encerra o negócio');
});

test('negócio: funcionários, formalização e limite do MEI', () => {
  const j = jogo({ m: 900000, extra: { biz: null } }), p = j.personagem();
  j.fundarNegocio('salao', 1, false);
  assert.equal(p.biz.formal, 'mei');
  const contratar = acao(j, 'neg:contratar');
  assert.ok(contratar.ok);
  let r = contratar.fn();
  assert.equal(p.biz.func, 1);
  r = contratar.fn();
  assert.match(r[0], /MEI/);
  assert.equal(p.biz.func, 1);
  acao(j, 'neg:formalizar').fn();
  assert.equal(p.biz.formal, 'me');
  assert.equal(acao(j, 'neg:formalizar'), undefined);
  acao(j, 'neg:contratar').fn();
  assert.equal(p.biz.func, 2);
  // a informação do negócio aparece na carreira
  assert.match(acao(j, 'neg:info').motivo, /2 funcionário/);
  assert.equal(p.biz && j.personagem().biz.n.length > 3, true);
});

test('negócio antigo é migrado e crises têm decisões', () => {
  const j = jogo({ extra: { biz: { n: 'Mercadinho da Rua' } } });
  const b = j.personagem().biz;
  assert.equal(b.ramo, 'loja');
  assert.equal(b.n, 'Mercadinho da Rua');
  assert.ok(b.cx >= 0 && b.imob > 0);
  for (const c of j.CRISES_NEG) assert.ok(c.t(b).length > 10 && c.c(b).length >= 2, c.id);
  const sem = jogo({ extra: { biz: null } });
  assert.equal(sem.ACTS().concat(sem.CARR()).find(x => x.k === 'm21:abrirneg').ok, true);
});

test('filhos atípicos: autismo e síndrome de Down aparecem em taxas realistas', () => {
  const j = jogo();
  let down = 0, tea = 0; const N = 6000;
  for (let i = 0; i < N; i++) { const f = filho({ a: 0, atip: undefined }); j.rolarAtipia(f); if (f.atip?.t === 'down') down++; if (f.atip?.t === 'autismo') tea++; }
  assert.ok(down > 3 && down < 60, `down ${down}`);
  assert.ok(tea > 80 && tea < 260, `tea ${tea}`);
  // filhos mais velhos de saves antigos não ganham diagnóstico retroativo
  const f = filho({ a: 9, atip: undefined }); j.rolarAtipia(f); assert.equal(f.atip, null);
});

test('diagnóstico de autismo: suspeita, avaliação e direitos', () => {
  const j = jogo(), p = j.personagem();
  const f = filho({ a: 3, g: 'F', n: 'Alice Souza', atip: { t: 'autismo', nv: 2, dx: null, dxIdade: 3, prog: 40, terap: {} } });
  p.fil.push(f);
  j.anoAtipicos();
  assert.match(j.Q[0].t, /sinais que chamam atenção/);
  assert.equal(j.Q[0].ch.length, 3);
  escolher(j, 1); // avaliação particular
  assert.ok(f.atip.dx);
  assert.match(j.Q[0].x, /Berenice Piana/);
  assert.match(j.Q[0].x, /não é doença nem culpa/);
  escolher(j, 1);
  assert.equal(p.cuid.grupo, true);
  assert.ok(f.atip.terap.fono && f.atip.terap.to, 'terapias começam pelo SUS');
  assert.equal(j.filhosAtip().length, 1);
});

test('síndrome de Down é identificada logo no primeiro ano e o texto acolhe', () => {
  const j = jogo(), p = j.personagem();
  const f = filho({ a: 0, atip: { t: 'down', nv: 1, dx: null, dxIdade: 0, prog: 40, terap: {}, cardio: true } });
  p.fil.push(f);
  j.anoAtipicos();
  assert.match(j.Q[0].x, /trissomia do 21/);
  assert.match(j.Q[0].x, /não é doença/);
  assert.equal(f.atip.terap.fisio, 'sus');
  assert.ok(j.EVENTOS_ATIP.find(e => e.id === 'cardio').ok(f, f.atip));
});

test('cuidar cansa: o cansaço tira pontos e a rede de apoio recupera o fôlego', () => {
  const j = jogo({ age: 34 }), p = j.personagem();
  assert.equal(j.tetoAno(), 12);
  assert.equal(j.tetoDia(), 3);
  p.fil.push(filho({ a: 6, atip: { t: 'autismo', nv: 3, dx: 2025, prog: 40, terap: {} } }), filho({ n: 'Lia Souza', g: 'F', a: 3, atip: { t: 'down', nv: 2, dx: 2025, prog: 40, terap: {} } }));
  p.pais[0].vivo = false;
  j.atualizarCansaco();
  assert.ok(j.cansaco() >= 60, `cansaço ${j.cansaco()}`);
  assert.ok(j.tetoAno() <= 9);
  assert.equal(j.tetoDia(), 2);
  // o bloqueio de ponto usa o novo teto
  p.tempo.gastoAno = j.tetoAno();
  assert.match(j.bloqueioTempo('qualquer'), /Sem pontos neste ano/);
  // com rede de apoio (pai, avó e grupo) o cansaço diminui
  p.pais[0].vivo = true; p.par = { n: 'Caio Souza', g: 'M', a: 36, rel: 90, confianca: 80, romance: 70, historico: [], vivo: true, cas: true, id: 'npc-par' };
  p.cuid.grupo = true;
  const antes = j.cansaco();
  j.atualizarCansaco();
  assert.ok(j.cansaco() < antes);
  assert.ok(j.redeApoio() >= 3);
  // descansar com ajuda reduz mais
  const d = j.ACTS().find(x => x.k === 'cuid:descanso');
  if (j.cansaco() >= 20) { assert.ok(d.ok); const c = j.cansaco(); d.fn(); assert.ok(j.cansaco() < c); }
  // e a ação aparece na interface com o resumo
  assert.match(j.ACTS().find(x => x.k === 'cuid:info').motivo, /pontos por ano/);
});

test('terapias: SUS tem fila, plano cobra coparticipação e particular custa caro', () => {
  const j = jogo({ age: 35, m: 200000 }), p = j.personagem();
  const f = filho({ a: 6, atip: { t: 'autismo', nv: 2, dx: 2024, prog: 40, terap: { fono: 'part', to: 'sus', psi: 'plano' } } });
  p.fil.push(f);
  p.cls = 0; // sem plano de saúde
  const antes = p.m;
  j.anoAtipicos();
  assert.ok(p.livro.some(x => /Fonoaudiologia de Davi/.test(x.motivo)), 'particular cobra');
  assert.equal(f.atip.terap.psi, 'sus', 'sem plano, volta para a fila do SUS');
  assert.ok(antes - p.m >= j.TERAPIAS.fono.custo);
  j.menuTerapias(f);
  assert.match(j.Q[0].ch[0][0], /Fonoaudiologia · particular/);
  assert.equal(j.Q[0].ch.filter(c => /Síndrome|Fisioterapia/.test(c[0])).length, 0, 'fisio é só para Down');
  // desenvolvimento cresce mais com terapia do que sem
  const cresce = terap => { let t = 0; for (let s = 1; s <= 40; s++) { const x = jogo({ age: 35, m: 900000, seed: s * 5 }); const ff = filho({ a: 6, atip: { t: 'autismo', nv: 2, dx: 2024, prog: 40, terap } }); x.personagem().fil.push(ff); x.anoAtipicos(); t += ff.atip.prog - 40; } return t / 40; };
  assert.ok(cresce({ fono: 'part', to: 'part', psi: 'part' }) > cresce({}) + 3);
});

test('BPC depende da renda por pessoa e da avaliação; entra no orçamento e pode ser cancelado', () => {
  const rico = jogo({ age: 40, extra: { job: { n: 'Gerente', sal: 9000, trilha: 'atendimento', nivel: 1, base: 'Gerente' }, intervalos: [{ diaInicio: 1, diaFim: null, anualCent: 9000 * 13 * 100, cargo: 'Gerente', trilha: 'atendimento' }] } });
  const fr = filho({ atip: { t: 'autismo', nv: 3, dx: 2024, prog: 40, terap: {} } });
  rico.personagem().fil.push(fr);
  assert.match(rico.pedirBpc(fr)[0], /passa de 1\/4 do salário mínimo/);
  assert.equal(fr.atip.bpc, undefined);
  let aprov = 0;
  for (let s = 1; s <= 80; s++) { const j = jogo({ age: 40, seed: s * 9 }); const f = filho({ atip: { t: 'autismo', nv: 3, dx: 2024, prog: 40, terap: {} } }); j.personagem().fil.push(f); j.pedirBpc(f); if (f.atip.bpc) aprov++; }
  assert.ok(aprov > 60, `aprovados ${aprov}`);
  const j = jogo({ age: 40 }), p = j.personagem();
  const f = filho({ atip: { t: 'down', nv: 2, dx: 2024, prog: 40, terap: {}, bpc: true } });
  p.fil.push(f);
  const m0 = p.m;
  j.anoAtipicos();
  assert.ok(p.livro.some(x => /BPC de Davi/.test(x.motivo) && x.valorCent === 1518 * 12 * 100));
  assert.ok(p.m > m0 - 6000);
  // renda sobe: BPC cancelado na reavaliação
  p.job = { n: 'Gerente', sal: 20000, trilha: 'atendimento', nivel: 1, base: 'Gerente' };
  p.intervalos = [{ diaInicio: 1, diaFim: null, anualCent: 20000 * 13 * 100, cargo: 'Gerente', trilha: 'atendimento' }];
  j.anoAtipicos();
  assert.equal(f.atip.bpc, false);
});

test('escola inclusiva é direito, e a recusa de matrícula gera denúncia', () => {
  let recusou = false;
  for (let s = 1; s <= 80 && !recusou; s++) {
    const j = jogo({ age: 35, seed: s * 3 }), p = j.personagem();
    const f = filho({ a: 5, atip: { t: 'down', nv: 2, dx: 2024, prog: 40, terap: {} } });
    p.fil.push(f);
    j.menuEscola(f);
    assert.match(j.Q[0].x, /Lei Brasileira de Inclusão/);
    const r = escolher(j, 0);
    if (j.Q.length) { recusou = true; assert.match(j.Q[0].x, /crime/); escolher(j, 0); assert.ok(['inclusiva', 'especial', 'casa'].includes(f.atip.esc)); }
  }
  assert.ok(recusou);
});

test('eventos acolhedores de filhos atípicos têm textos e escolhas completos', () => {
  const j = jogo({ age: 35 }), p = j.personagem();
  p.par = { n: 'Caio Souza', g: 'M', a: 36, rel: 70, confianca: 60, romance: 50, historico: [], vivo: true, cas: true, id: 'npc-par' };
  p.fil.push(filho({ n: 'Bia Souza', g: 'F', a: 7, atip: { t: 'down', nv: 1, dx: 2024, prog: 70, terap: { fono: 'plano' }, esc: 'inclusiva' } }));
  p.fil.push(filho({ a: 9, atip: { t: 'autismo', nv: 2, dx: 2024, prog: 70, terap: {}, esc: 'inclusiva' } }));
  p.cansaco = 50;
  for (const [i, e] of j.EVENTOS_ATIP.entries()) for (const f of p.fil) {
    if (!e.ok(f, f.atip)) continue;
    const t = e.t(f, f.atip, 'X'), c = e.c(f, f.atip, 'X');
    assert.ok(t.length > 20, e.id);
    assert.ok(c.length >= 1);
    for (const [, fn] of c) { const r = fn(); assert.ok(r === undefined || typeof r === 'string' || Array.isArray(r), e.id); }
    j.Q.length = 0;
  }
  j.personagem().fil[1].a = 3;
  assert.equal(typeof j.eventoAtip(), 'boolean');
});

test('gravidez na adolescência: menina conta, escolhe o caminho e o bebê nasce', () => {
  const j = jogo({ age: 16, g: 'F', cls: 0, m: 0 }), p = j.personagem();
  p.sch = 'pública'; p.escola = { nivel: 'medio', serie: 1, reprov: 0, reprovNivel: 0, boletins: [], afin: {}, ano: {}, tecnico: '', mediaMedio: 0 };
  j.gravidezAdolescenteEu();
  assert.match(j.Q[0].t, /Teste positivo na adolescência/);
  assert.match(j.Q[0].x, /SUS faz o pré-natal/);
  assert.equal(j.Q[0].ch.length, 3);
  const r = escolher(j, 0);
  assert.match(r[0], /Mae|Seus pais|família|raiva/);
  assert.match(j.Q[0].t, /E agora/);
  assert.match(j.Q[0].ch[2][0], /adoção/);
  escolher(j, 0); // continuar estudando
  const g = p.intimo.gestacoes[0];
  assert.ok(g.adolescente && g.mora);
  assert.equal(p.escola.ano.suspenso, 1, 'a rotina pesa nas notas');
  assert.ok(p.sch, 'continua na escola');
  // nascimento no ano seguinte, ainda menor de idade
  g.ano = j.year();
  j.nascerGestacoes();
  assert.equal(p.fil.length, 1);
  assert.equal(p.intimo.gestacoes.length, 0);
  assert.equal(p.flags.maeouPaiAdolescente, j.year());
  j.Q.length = 0;
  // cuidar de um bebê sendo menor de idade cansa
  p.pais[0].vivo = false;
  j.atualizarCansaco();
  assert.ok(j.cansaco() >= 10);
});

test('gravidez na adolescência: parar a escola e voltar depois; entrega voluntária é um direito', () => {
  const j = jogo({ age: 15, g: 'F', cls: 0 }), p = j.personagem();
  p.sch = 'pública'; p.escola = { nivel: 'fund', serie: 9, reprov: 0, reprovNivel: 0, boletins: [], afin: {}, ano: {}, tecnico: '', mediaMedio: 0 };
  j.gravidezAdolescenteEu();
  escolher(j, 1); // enfermeira do posto
  assert.equal(p.flags.apoioProfissional, j.year());
  escolher(j, 1); // parar de estudar por um tempo
  assert.equal(p.sch, null);
  assert.equal(p.escolaPausada.sch, 'pública');
  assert.ok(j.ACTS().some(x => x.k === 'm21:voltar'));
  const r = j.ACTS().find(x => x.k === 'm21:voltar').fn();
  assert.match(r[0], /Voltar a estudar|voltou a estudar/i);
  assert.equal(p.sch, 'pública');
  assert.equal(p.escolaPausada, null);
  // entrega voluntária: sem bebê, com acompanhamento
  const k = jogo({ age: 17, g: 'F' }), pk = k.personagem();
  k.gravidezAdolescenteEu(); escolher(k, 0); escolher(k, 2);
  assert.equal(pk.intimo.gestacoes.length, 0);
  assert.match(pk.log.at(-1).l.map(x => x[0]).join(' '), /Vara da Infância/);
});

test('gravidez na adolescência: o rapaz assume, trabalha ou foge, com consequências diferentes', () => {
  const monta = () => { const j = jogo({ age: 17, g: 'M' }), p = j.personagem(); p.sch = 'pública'; p.escola = { nivel: 'medio', serie: 2, reprov: 0, reprovNivel: 0, boletins: [], afin: {}, ano: {}, tecnico: '', mediaMedio: 0 }; p.par = { n: 'Nina Lima', g: 'F', a: 16, rel: 70, confianca: 60, romance: 60, vivo: true, id: 'npc-nina', historico: [] }; return [j, p]; };
  let [j, p] = monta();
  j.gravidezAdolescenteEle(p.par);
  assert.match(j.Q[0].x, /você é o pai/);
  escolher(j, 0);
  assert.equal(p.intimo.gestacoes[0].copai, true);
  assert.equal(p.sch, 'pública');
  [j, p] = monta();
  j.gravidezAdolescenteEle(p.par);
  const m0 = p.m;
  escolher(j, 1);
  assert.equal(p.sch, null);
  assert.ok(p.m > m0, 'bicos para ajudar');
  [j, p] = monta();
  j.gravidezAdolescenteEle(p.par);
  const rel = p.pais[0].rel;
  escolher(j, 2);
  assert.equal(p.intimo.gestacoes[0].pensao, 'paga');
  assert.ok(p.pais[0].rel < rel);
  p.intimo.gestacoes[0].ano = j.year();
  j.nascerGestacoes();
  assert.equal(p.intimo.pensoes.length, 1, 'a pensão fica registrada para quando houver renda');
});

test('o risco existe só entre 14 e 17 anos e a prevenção no posto reduz a chance', () => {
  const taxa = (age, prev, g = 'F') => { const j = jogo({ age, g, seed: 77, cls: 0 }); let n = 0; for (let i = 0; i < 3000; i++) { j.Q.length = 0; if (prev) j.personagem().flags.preven = j.year(); j.anoGravidezAdolescente(); if (j.Q.length) n++; } return n; };
  assert.equal(taxa(12, false), 0);
  assert.equal(taxa(18, false), 0);
  const sem = taxa(16, false), com = taxa(16, true);
  assert.ok(sem > 40, `sem ${sem}`);
  assert.ok(com < sem * .6, `com ${com} sem ${sem}`);
  const j = jogo({ age: 15 });
  const a = j.ACTS().find(x => x.k === 'prev:posto');
  assert.ok(a && a.ok);
  const r = a.fn();
  assert.match(r[0], /sigilo/);
  assert.equal(j.personagem().flags.preven, j.year());
  assert.ok(!jogo({ age: 19 }).ACTS().some(x => x.k === 'prev:posto'));
});

test('virar o ano com tudo ativo não quebra e preserva a vida', () => {
  for (const [seed, age, g] of [[3, 14, 'F'], [8, 16, 'M'], [12, 24, 'F'], [20, 33, 'M'], [29, 45, 'F']]) {
    const j = jogo({ seed, age, g, m: 300000, extra: { biz: null } }), p = j.personagem();
    j.fundarNegocio('padaria', age >= 18 ? 1 : 0, false);
    if (age >= 18) {
      Object.assign(j.vic().d, { alcool: { uso: 'regular', dep: 55, limpo: 0, rec: 0, ini: 2020, anos: 3 }, tabaco: { uso: 'regular', dep: 60, limpo: 0, rec: 0, ini: 2018, anos: 8 } });
      p.fil.push(filho({ a: 4, atip: { t: 'autismo', nv: 2, dx: 2025, prog: 40, terap: { fono: 'sus' } } }));
    }
    for (let i = 0; i < 12 && p.vivo; i++) { drenar(j); p.episodio = null; j.ageUp(); drenar(j); p.episodio = null; }
    assert.ok(p.age > age, `${seed}: idade ${p.age}`);
    assert.ok(Number.isFinite(p.m) && Number.isFinite(p.cansaco) && p.cansaco >= 0 && p.cansaco <= 100);
    assert.ok(p.fe && p.vic);
  }
});

test('a ficha reúne fé, vícios, negócio e filhos atípicos', () => {
  const j = jogo({ age: 38, m: 300000, extra: { biz: null } }), p = j.personagem();
  j.fundarNegocio('oficina', 1, false);
  j.experimentar('maconha');
  p.fil.push(filho({ atip: { t: 'down', nv: 1, dx: 2024, prog: 55, terap: {}, bpc: true } }));
  j.atualizarCansaco();
  const h = j.ficha021(rows => rows.map(r => r.join(': ')).join(' | '));
  assert.match(h, /Fé: Católica/);
  assert.match(h, /Maconha: ocasional/);
  assert.match(h, /Oficina mecânica/);
  assert.match(h, /síndrome de Down.*recebe BPC/);
  j.sheetAbrir('f');
  const ac = j.ACTS();
  assert.ok(ac.some(x => x.k === 'm21:cuid:' + p.fil[0].id));
});

test('a religião da criação muda a reação ao teste positivo e o save antigo ganha fé, vícios e energia', () => {
  const conta = fe => { const j = jogo({ age: 16, seed: 9, extra: { fe: { id: fe, origem: fe, fervor: fe === 'ateismo' ? 0 : 90, com: 80, conv: [], intol: 0, freq: 0 } } }); let n = 0; for (let i = 0; i < 1500; i++) if (j.reacaoFamiliaGravidez() === 0) n++; return n; };
  const acolhe = conta('evangelica'), acolhe2 = conta('ateismo');
  assert.ok(acolhe2 > acolhe, `${acolhe} ${acolhe2}`);
  const velho = jogo({ extra: { fe: undefined } });
  const p = velho.personagem();
  assert.ok(p.fe && p.vic && p.cansaco === 0 && p.cuid);
});
