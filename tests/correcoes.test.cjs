const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 40, sau = 80, m = 0, cls = 1, seed = 2024, g = 'F', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,perfilDe,resumoSemConvivencia,anoSocial,aproximacaoSocial,
      redeDeApoio,finance,anoDoencas,avisarSemTratamento,EV,prepararNPC,person,year,DOENCAS,recuperacaoNatural,tetoSaudeNatural};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls, seed,
    s: { fel: 60, sau, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return { ...api, linhas: () => api.personagem().log.at(-1).l.map(([t]) => t), mc: () => elements.get('mc')?.children || [] };
}

test('personalidade concorda com o gênero da pessoa', () => {
  const j = jogo();
  assert.equal(j.perfilDe({ g: 'F', personalidade: 'Brincalhão(ona)' }), 'Brincalhona');
  assert.equal(j.perfilDe({ g: 'M', personalidade: 'Brincalhão(ona)' }), 'Brincalhão');
  assert.equal(j.perfilDe({ g: 'F', personalidade: 'Carinhoso(a)' }), 'Carinhosa');
  assert.equal(j.perfilDe({ g: 'M', personalidade: 'Extrovertido(a)' }), 'Extrovertido');
  assert.equal(j.perfilDe({ g: 'F', personalidade: 'Cabeça-dura' }), 'Cabeça-dura');
});

test('"Alguém se aproxima" concorda com o gênero e não repete antes de 3 anos', () => {
  let vistos = 0;
  for (let seed = 1; seed < 200 && vistos < 20; seed++) {
    const j = jogo({ age: 30, seed });
    if (!j.aproximacaoSocial()) continue;
    vistos++;
    const x = j.Q[0].x;
    assert.doesNotMatch(x, /Ela parece (brincalhão|carinhoso|tranquilo|reservado|ambicioso|extrovertido)\b/, x);
    assert.doesNotMatch(x, /Ele parece (brincalhona|carinhosa|tranquila|reservada|ambiciosa|extrovertida)\b/, x);
    j.Q.length = 0;
    const p = j.personagem();
    for (let i = 0; i < 30; i++) assert.equal(j.aproximacaoSocial(), false, 'no mesmo ano não repete');
    p.age += 2;
    for (let i = 0; i < 30; i++) assert.equal(j.aproximacaoSocial(), false, 'dois anos depois ainda não');
  }
  assert.ok(vistos >= 10);
});

test('na velhice, quem se aproxima aparece em lugares da terceira idade', () => {
  const lugares = /praça|igreja|terceira idade|banco|posto de saúde|baile da saudade|hidroginástica|feira/;
  let vistos = 0;
  for (let seed = 1; seed < 120 && vistos < 8; seed++) {
    const j = jogo({ age: 75, seed });
    if (!j.aproximacaoSocial()) continue;
    vistos++;
    assert.match(j.Q[0].x, lugares, j.Q[0].x);
  }
  assert.ok(vistos >= 4);
});

test('"Sem convivência" vira uma linha só por ano', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  for (let i = 0; i < 6; i++) p.amigos.push(j.prepararNPC({ ...j.person(i % 2 ? 'F' : 'M', 40, 1), rel: 70 }, 'Amizade'));
  j.anoSocial(j.year() - 1);
  const linhas = j.linhas().filter(t => t.startsWith('Sem convivência'));
  assert.equal(linhas.length, 1, linhas.join('\n'));
  assert.match(linhas[0], /e mais 2 pessoas/);
});

test('sem renda, o Bolsa Família e a família ajudam e a dívida não cresce todo ano', () => {
  const j = jogo({ age: 35, m: 0 }), p = j.personagem();
  p.pais.push({ ...j.person('F', 62, 1), papel: 'Mãe', rel: 80 });
  for (let i = 0; i < 6; i++) { j.finance(0, 0); p.age++; p.log.push({ a: p.age, l: [] }); }
  const total = p.div.reduce((t, d) => t + d.sCent, 0) / 100;
  assert.equal(total, 0, 'com Bolsa Família e ajuda da mãe, as contas fecham');
  assert.ok(p.livro.some(x => x.motivo === 'Bolsa Família'));
  assert.ok(p.livro.some(x => x.motivo === 'Ajuda da família'));
  const historias = p.log.flatMap(y => y.l).filter(([t]) => t.includes('CadÚnico'));
  assert.equal(historias.length, 1, 'o diário conta a entrada no benefício uma vez só');
});

test('com 65 anos ou mais e sem aposentadoria, vem o BPC', () => {
  const j = jogo({ age: 70, m: 0 }), p = j.personagem();
  j.finance(0, 0);
  assert.ok(p.livro.some(x => x.motivo.startsWith('BPC')));
});

test('quem tem dinheiro guardado ou está numa facção não recebe benefício', () => {
  const rico = jogo({ age: 35, m: 500000 });
  rico.finance(0, 0);
  assert.ok(!rico.personagem().livro.some(x => x.motivo === 'Bolsa Família'));
  const faccao = jogo({ age: 35, m: 0 });
  faccao.personagem().crime.faccao = 'pcc';
  faccao.finance(0, 0);
  assert.ok(!faccao.personagem().livro.some(x => x.motivo === 'Bolsa Família'));
});

test('doença crônica sem tratamento gera aviso com botão direto para o SUS', () => {
  const j = jogo({ age: 50, sau: 90, m: 0, seed: 3 }), p = j.personagem();
  p.doencas = [{ id: 'diabetes', ano: 2040, diag: true, tratada: false, anos: 1 }];
  j.avisarSemTratamento();
  assert.match(j.Q[0].t, /Doença sem tratamento/);
  assert.match(j.Q[0].ch[0][0], /SUS/);
  j.Q[0].ch[0][1]();
  assert.equal(p.doencas[0].tratada, true);
  assert.equal(p.doencas[0].sus, true);
});

test('no SUS, quem não pode pagar continua o tratamento pela Farmácia Popular', () => {
  for (let s = 1; s <= 40; s++) {
    const j = jogo({ age: 60, sau: 90, m: 0, seed: s * 13 }), p = j.personagem();
    p.doencas = [{ id: 'diabetes', ano: 2040, diag: true, tratada: true, sus: true, custo: 180, anos: 0 }];
    j.anoDoencas();
    if (!p.vivo) continue;
    assert.equal(p.doencas[0].tratada, true);
  }
});

test('sem família, os bicos completam o que o Bolsa Família não cobre', () => {
  const j = jogo({ age: 30, m: 0 }), p = j.personagem();
  for (let i = 0; i < 5; i++) { j.finance(0, 0); p.age++; p.log.push({ a: p.age, l: [] }); }
  assert.ok(p.livro.some(x => x.motivo === 'Bicos'));
  assert.equal(p.div.filter(d => d.n === 'Custo de vida e moradia').length, 0);
});

test('a saúde se recupera sozinha até um teto que cai com a idade', () => {
  const j = jogo({ age: 25, sau: 40 }), p = j.personagem();
  const ganho = j.recuperacaoNatural();
  assert.ok(ganho >= 2 && ganho <= 5, 'ganho ' + ganho);
  p.s.sau = 90; assert.equal(j.recuperacaoNatural(), 0, 'acima do teto não sobe');
  assert.ok(j.tetoSaudeNatural(80) < j.tetoSaudeNatural(40));
  const doente = jogo({ age: 25, sau: 40 }), q = doente.personagem();
  q.doencas = [{ id: 'diabetes', ano: 2040, diag: true, tratada: false, anos: 1 }];
  let soma = 0; for (let i = 0; i < 20; i++) { q.s.sau = 40; soma += doente.recuperacaoNatural(); }
  assert.ok(soma <= 20 * 3, 'doença sem tratamento recupera menos: ' + soma);
});

test('a velhice tem pelo menos tantos eventos gerais quanto a meia-idade', () => {
  const j = jogo();
  const conta = idade => j.EV.filter(e => !e.id && idade >= e.a[0] && idade <= e.a[1]).length;
  assert.ok(conta(85) >= conta(50), `85: ${conta(85)} x 50: ${conta(50)}`);
  assert.ok(conta(92) >= 25, '92: ' + conta(92));
});
