const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo(saved) {
  const elements = new Map();
  const element = () => ({
    dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, append() {}, focus() {}, querySelector() {}
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    querySelectorAll: () => [],
    createElement: element
  };
  const localStorage = {
    getItem: () => saved,
    setItem: (_, value) => { saved = value; }
  };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={act,gastarTempo,proximoDia,confirmarAno,boot,migrate,novoTempo,bloqueioTempo,Q,
      personagem:()=>P, carregar:p=>{P=migrate(p)}, salvar:()=>save(), abrirEpisodio};
  }`);
  const math = Object.create(Math);
  math.random = () => 0.5;
  const scriptContext = { document, localStorage, addEventListener() {}, scrollTo() {}, window: {}, Math: math };
  vm.runInNewContext(setup, scriptContext);
  const api = scriptContext.api;
  api.carregar({
    age: 21, vivo: true, nome: 'Teste', g: 'F', cid: 'Rio de Janeiro', reg: 'SE', cor: 'Branca', cls: 1,
    s: { fel: 70, sau: 100, int: 50, apa: 50 }, m: 0, pais: [], fil: [],
    bens: {}, div: [], flags: {}, used: [], tempo: api.novoTempo(), log: [{ a: 21, l: [] }],
    look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  return { ...api, salvo: () => saved };
}

test('viagem e consulta esgotam o dia; virar o dia conserva o gasto anual', () => {
  const j = jogo();
  assert.equal(j.gastarTempo('via'), true);
  assert.equal(j.gastarTempo('sus'), true);
  assert.equal(j.gastarTempo('est'), false);
  j.proximoDia();
  assert.equal(j.personagem().tempo.gastoAno, 3);
  assert.equal(j.personagem().tempo.gastoDia, 0);
  assert.equal(j.gastarTempo('est'), true);
});

test('estudo e treino compartilham cotas por categoria', () => {
  const j = jogo();
  for (let i = 0; i < 3; i++) {
    assert.equal(j.gastarTempo('est'), true);
    assert.equal(j.gastarTempo('fura'), false);
    assert.equal(j.gastarTempo('pel'), true);
    assert.equal(j.gastarTempo('acad'), false);
    j.proximoDia();
  }
  assert.equal(j.gastarTempo('fura'), false);
  assert.equal(j.gastarTempo('acad'), false);
});

test('cota anual persiste após reload e passar do último dia não envelhece', () => {
  const j = jogo();
  for (let i = 0; i < 12; i++) {
    assert.equal(j.gastarTempo('teste'+i), true);
    j.proximoDia();
  }
  j.personagem().tempo.dia = 365;
  j.salvar();
  const recarregado = jogo(j.salvo());
  recarregado.boot();
  recarregado.proximoDia();
  assert.equal(recarregado.personagem().tempo.dia, 365);
  assert.equal(recarregado.personagem().age, 21);
  assert.equal(recarregado.gastarTempo('est'), false);
});

test('migração guarda ações anteriores e preserva idade e saldo', () => {
  const j = jogo();
  const p = j.personagem();
  delete p.tempo;
  p.used = ['via', 'est', 'emp'];
  p.m = 250;
  j.carregar(p);
  assert.equal(p.age, 21);
  assert.equal(p.m, 250);
  assert.equal(p.tempo.gastoAno, 3);
  assert.equal(j.gastarTempo('via'), false);
});

test('confirmar a virada avança um ano e restaura o orçamento', () => {
  const j = jogo();
  Object.assign(j.personagem().tempo, { dia: 12, gastoDia: 3, gastoAno: 12 });
  j.confirmarAno();
  j.Q.shift().ch[0][1]();
  assert.equal(j.personagem().age, 22);
  assert.equal(j.personagem().tempo.dia, 1);
  assert.equal(j.personagem().tempo.gastoAno, 0);
  assert.equal(j.personagem().episodio, 22);
  j.confirmarAno();
  assert.equal(j.personagem().age, 22);
});

test('episódio salvo reabre sem custo de tempo e a escolha só tem efeito uma vez', () => {
  const j = jogo();
  Object.assign(j.personagem(), { episodio: 22, m: 200 });
  j.personagem().tempo.gastoAno = 12;
  j.salvar();
  const r = jogo(j.salvo());
  r.boot();
  assert.equal(r.Q[0].t, 'Mudança de última hora');
  const escolha = r.Q[0].ch[1][1];
  escolha();
  escolha();
  assert.equal(r.personagem().m, 50);
  assert.equal(r.personagem().tempo.gastoAno, 12);
  assert.equal(r.personagem().episodio, null);
});
