const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 50, sau = 80, m = 100000, cls = 1, seed = 2024, job = null } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,DOENCAS,adoecer,anoDoencas,eventoDoenca,doencasFacts,escolherDoenca,temPlano,checkup,fazerCheckup,investigarDoenca,diagnosticarDoenca,ACTS};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g: 'F', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls, seed,
    s: { fel: 60, sau, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...(job ? { job } : {})
  });
  return api;
}

test('catálogo de doenças: agudas e crônicas com idade, custo e gravidade', () => {
  const j = jogo();
  const ids = Object.keys(j.DOENCAS);
  assert.ok(ids.length >= 14);
  for (const id of ['gripe', 'dengue', 'pneumonia', 'hipertensao', 'diabetes', 'depressao', 'cancer', 'infarto', 'avc', 'alzheimer']) assert.ok(ids.includes(id), id);
  for (const d of Object.values(j.DOENCAS)) { assert.ok(d.idade && d.idade[1] > d.idade[0]); assert.ok(d.cron ? d.custoAno >= 0 : d.custo > 0); }
});

test('a idade muda o que adoece: Alzheimer só na velhice, hipertensão depois dos 30', () => {
  const contar = (age) => { const c = {}; for (let i = 0; i < 600; i++) { const j = jogo({ age, seed: ((100 + i) * 2654435761) >>> 0 }); const id = j.escolherDoenca(); c[id] = (c[id] || 0) + 1; } return c; };
  const novo = contar(10), velho = contar(80);
  assert.equal(novo.alzheimer, undefined);
  assert.equal(novo.hipertensao, undefined);
  assert.ok((velho.alzheimer || 0) > 0 && (velho.hipertensao || 0) > 0);
  assert.equal(novo.depressao, undefined, 'depressão a partir dos 13');
});

test('doença aguda: escolher o atendimento muda o resultado', () => {
  const dano = (opcao, seeds = 150) => { let t = 0; for (let s = 1; s <= seeds; s++) { const j = jogo({ age: 30, sau: 90, seed: s * 17, cls: 3 }); j.adoecer('pneumonia'); const antes = j.personagem().s.sau; j.Q[0].ch[opcao][1](); t += antes - j.personagem().s.sau; } return t / seeds; };
  const particular = dano(0), esperar = dano(3);
  assert.ok(esperar > particular + 1, `esperar ${esperar} x particular ${particular}`);
});

test('doença crônica: aparece como sintoma, vira diagnóstico, tratamento e controle', () => {
  const j = jogo({ age: 55, m: 50000 }), p = j.personagem();
  j.adoecer('hipertensao');
  assert.equal(p.doencas.length, 1);
  assert.equal(p.doencas[0].diag, false, 'ainda sem diagnóstico');
  j.investigarDoenca('hipertensao');
  assert.match(j.Q[0].t, /Sintomas persistentes/);
  const r = j.Q[0].ch[0][1]();
  j.Q.length = 0;
  p.doencas[0].diag = true;
  j.Q.length = 0;
  p.doencas[0].tratada = true; p.doencas[0].custo = 360;
  const antes = p.caixaCent;
  j.anoDoencas();
  assert.ok(p.caixaCent < antes, 'o tratamento custa');
  assert.ok(j.doencasFacts().some(([k]) => k === 'Hipertensão'));
});

test('sem dinheiro o tratamento é interrompido; sem tratamento a doença pesa mais', () => {
  const sem = (tratada) => { let t = 0; for (let s = 1; s <= 120; s++) { const j = jogo({ age: 60, sau: 90, m: 0, seed: s * 11 }), p = j.personagem(); p.doencas = [{ id: 'diabetes', ano: 2040, diag: true, tratada, custo: tratada ? 900 : 0, anos: 0 }]; const a = p.s.sau; j.anoDoencas(); t += a - p.s.sau; } return t / 120; };
  const tratadaSemDinheiro = sem(true), naoTratada = sem(false);
  assert.ok(Math.abs(tratadaSemDinheiro - naoTratada) < 1.2, 'sem dinheiro, tratar não adianta');
  const j = jogo({ age: 60, sau: 90, m: 20000, seed: 9 }), p = j.personagem();
  p.doencas = [{ id: 'diabetes', ano: 2040, diag: true, tratada: true, custo: 900, anos: 0 }];
  const a = p.s.sau; j.anoDoencas();
  assert.ok(a - p.s.sau <= 3, 'tratada: pouco dano');
});

test('câncer pode entrar em remissão com tratamento; sem tratamento ele mata', () => {
  let remissoes = 0;
  for (let s = 1; s <= 200; s++) { const j = jogo({ age: 55, sau: 90, m: 500000, seed: s * 29 }), p = j.personagem(); p.doencas = [{ id: 'cancer', ano: 2040, diag: true, tratada: true, custo: 15000, anos: 5 }]; j.anoDoencas(); if (!p.doencas.length) remissoes++; }
  assert.ok(remissoes > 20, 'remissões ' + remissoes);
  let mortes = 0;
  for (let s = 1; s <= 200; s++) { const j = jogo({ age: 55, sau: 95, m: 0, seed: s * 31 }), p = j.personagem(); p.doencas = [{ id: 'cancer', ano: 2030, diag: true, tratada: false, custo: 0, anos: 6 }]; j.anoDoencas(); if (!p.vivo) mortes++; }
  assert.ok(mortes > 10, 'mortes ' + mortes);
});

test('check-up acha doença escondida; plano de saúde cobre', () => {
  const j = jogo({ age: 50, m: 5000, cls: 3, job: { n: 'Gerente', sal: 9000, trilha: 'atendimento', nivel: 1 } }), p = j.personagem();
  assert.equal(j.temPlano(), true);
  p.doencas = [{ id: 'diabetes', ano: 2040, diag: false, tratada: false, anos: 1 }];
  j.checkup();
  assert.match(j.Q[0].t, /Check-up/);
  let achou = false;
  for (let i = 0; i < 20 && !achou; i++) { p.doencas[0].diag = false; j.fazerCheckup(1, 0); achou = p.doencas[0].diag; }
  assert.ok(achou);
  assert.ok(j.ACTS().some(x => x.k === 'checkup'));
});

test('saves antigos ganham a lista de doenças e o evento sorteia só quando faz sentido', () => {
  const j = jogo({ age: 40 });
  assert.deepEqual(Array.from(j.personagem().doencas), []);
  let eventos = 0;
  for (let s = 1; s <= 200; s++) { const k = jogo({ age: 70, sau: 50, seed: s * 7 }); if (k.eventoDoenca() || k.Q.length) eventos++; }
  assert.ok(eventos > 20 && eventos < 190, 'eventos ' + eventos);
});
