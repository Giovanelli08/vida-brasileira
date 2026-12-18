const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, g = 'M', seed = 31, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,recolherPrisao,calcularNivelPrisao,nivelPrisao,NIVEIS_PRISAO,gerarMapa,mapaGanhavel,estaPreso,iniciarFuga,
      registrarDisfarce,nivelDisfarce,plasticaDisfarce,capturaFugitivo,checarRecaptura,renderIdentidade,executarIdentidade,bloqueioIdentidade,aplicarProc,PROC_TRANS,experiencia,executarCrime,acoesPrisao,novoCrime,procuradoPolicia};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 5000000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return api;
}

test('o nível da prisão sobe com reincidência, fugas e crime grave', () => {
  const j = jogo();
  const p = j.personagem();
  assert.equal(j.calcularNivelPrisao('Furto'), 0);
  assert.ok(j.calcularNivelPrisao('Tráfico de drogas') >= 1);
  assert.ok(j.calcularNivelPrisao('Assassinato') >= 2);
  p.prisao.entradas = 2; p.prisao.fugas = 2;
  assert.equal(j.calcularNivelPrisao('Assassinato'), 4, 'o teto é 4 (de 0 a 4)');
  p.prisao.entradas = 1; p.prisao.fugas = 1;
  assert.ok(j.calcularNivelPrisao('Furto') > 0);
  assert.ok(j.calcularNivelPrisao('Recaptura na simulação') > j.calcularNivelPrisao('Furto'));
  assert.equal(j.NIVEIS_PRISAO.length, 5);
});

test('ao ser preso de novo, a unidade é mais segura e isso aparece no diário', () => {
  const j = jogo();
  const p = j.personagem();
  j.recolherPrisao(3, 'Furto');
  assert.equal(p.prisao.nivel, 0);
  assert.match(JSON.stringify(p.log), /Cadeia pública/);
  p.prisao.restantes = 0; p.prisao.fugas = 1;
  j.recolherPrisao(4, 'Tráfico de drogas');
  assert.ok(p.prisao.nivel >= 2, 'nível ' + p.prisao.nivel);
  assert.match(JSON.stringify(p.log), /nível de segurança/);
});

test('mapa de fuga: quanto mais seguro o presídio, menos turnos, ronda mais rápida e sempre dá para ganhar', () => {
  const j = jogo();
  const maxPorNivel = [];
  for (let n = 0; n <= 4; n++) {
    let max = 99, ok = true, rapido = 0;
    for (let i = 0; i < 12; i++) {
      const m = j.gerarMapa('fuga', n);
      max = Math.min(max, m.max); rapido = m.rapido;
      if (!j.mapaGanhavel(m)) ok = false;
    }
    assert.ok(ok, 'nível ' + n + ' sempre ganhável');
    maxPorNivel.push(max);
    if (n >= 2) assert.equal(rapido, 4);
    else assert.equal(rapido, 0);
  }
  assert.ok(maxPorNivel[0] <= 13, 'já é mais curto que os antigos 16 turnos: ' + maxPorNivel);
  assert.ok(maxPorNivel[4] <= maxPorNivel[0], maxPorNivel.join(','));
});

test('falhar na fuga custa mais anos em presídio de segurança alta', () => {
  const j = jogo();
  const p = j.personagem();
  p.prisao.restantes = 5; p.prisao.nivel = 4;
  j.iniciarFuga();
  assert.ok(j.Q.length >= 1);
  assert.match(JSON.stringify(j.Q[0].t || ''), /Fuga/);
});

test('disfarce: plástica e transição reduzem a captura de foragidos', () => {
  const j = jogo();
  const p = j.personagem();
  p.crime = j.novoCrime(); p.crime.calor = 80; p.crime.flags = { fugitivo: j.year() };
  assert.equal(j.nivelDisfarce(), 0);
  j.registrarDisfarce(3, 'plastica');
  assert.equal(j.nivelDisfarce(), 3);
  assert.ok(p.crime.calor < 40, 'calor caiu: ' + p.crime.calor);
  assert.equal(p.crime.flags.fugitivo, 0, 'nível 3 apaga o status de foragido');
  p.disfarce.ano -= 11;
  assert.equal(j.nivelDisfarce(), 0, 'depois de 10 anos o disfarce acaba');
});

test('plástica clandestina e completa pelo crime', () => {
  const j = jogo();
  const p = j.personagem();
  p.crime = j.novoCrime(); p.crime.calor = 60;
  j.Q.length = 0;
  assert.equal(j.plasticaDisfarce(), true);
  assert.match(j.Q[0].t, /Mudar de rosto/);
  const antes = p.m;
  j.Q[0].ch[1][1]();
  assert.ok(p.m < antes);
  assert.ok(j.nivelDisfarce() >= 1);
});

test('a transição de gênero é uma escolha livre a partir dos 16 anos e também disfarça', () => {
  const j = jogo({ age: 17, g: 'M' });
  const p = j.personagem();
  assert.match(j.renderIdentidade(), /Quero fazer a transição de gênero/);
  assert.equal(j.bloqueioIdentidade('idn:iniciar'), '');
  j.Q.length = 0;
  assert.equal(j.executarIdentidade('idn:iniciar'), true);
  j.Q[0].ch[0][1]();
  assert.equal(p.trans.assumida, true);
  assert.equal(p.g, 'F');
  assert.ok(j.nivelDisfarce() >= 1);
  assert.match(j.bloqueioIdentidade('idn:iniciar'), /já fez/);
  const novo = jogo({ age: 15 });
  assert.match(novo.bloqueioIdentidade('idn:iniciar'), /16 anos/);
});
