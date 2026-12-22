const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 24, seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,M,year,ageUp,confirmarAno,
      voltaDisponivel,voltarNoTempo,voltaAplicar,voltaGuardar,toStart,
      abrirFicha:()=>{sheet='f';renderSheet(true)},
      fichaHtml:()=>document.getElementById('acts').innerHTML};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Viajante Teste', g: 'M', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 2, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 500000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const fechar = (limite = 80) => { let n = 0; while (api.Q.length + (elements.get('modal')?.hidden === false ? 1 : 0) > 0 && n++ < limite) { const b = mc().find(b => !b.disabled); if (!b) break; b.onclick(); } };
  return { ...api, mc, fechar, el: id => elements.get(id) };
}

test('0.45 sem avançar ano ainda, não há ano para voltar', () => {
  const j = jogo();
  assert.equal(j.voltaDisponivel(), false);
  j.abrirFicha();
  assert.match(j.fichaHtml(), /Nenhum ano para voltar ainda/);
  assert.match(j.fichaHtml(), /data-volta="1" disabled/);
});

test('0.45 depois de avançar, a ficha oferece voltar e a idade e o ano voltam', () => {
  const j = jogo();
  const p0 = j.personagem(), idade = p0.age, ano = j.year(), caixa = p0.m;
  j.ageUp(); j.fechar();
  const p1 = j.personagem();
  assert.equal(p1.age, idade + 1);
  assert.equal(j.voltaDisponivel(), true);
  j.abrirFicha();
  assert.match(j.fichaHtml(), /Voltar um ano no tempo/);
  assert.ok(j.voltaAplicar());
  const p2 = j.personagem();
  assert.equal(p2.age, idade);
  assert.equal(j.year(), ano);
  assert.equal(p2.nome, 'Viajante Teste');
  assert.ok(p2.log.at(-1).l.some(x => /voltou no tempo/.test(x[0])));
  assert.equal(j.voltaDisponivel(), false, 'só volta um ano por vez');
});

test('0.45.1 guarda até 5 anos e dá para voltar vários, um de cada vez', () => {
  const j = jogo();
  const idade0 = j.personagem().age;
  for (let i = 0; i < 7; i++) { j.ageUp(); j.fechar(); }
  assert.equal(j.personagem().age, idade0 + 7);
  j.abrirFicha();
  assert.match(j.fichaHtml(), /5 anos guardados/);
  for (let i = 1; i <= 5; i++) {
    assert.ok(j.voltaAplicar(), 'volta ' + i);
    assert.equal(j.personagem().age, idade0 + 7 - i);
  }
  assert.equal(j.voltaDisponivel(), false, 'acabaram as cópias');
  assert.equal(j.voltaAplicar(), false);
});

test('0.45 o ano refeito usa outro sorteio e dá para avançar de novo', () => {
  const j = jogo();
  const seed0 = j.personagem().seed;
  j.ageUp(); j.fechar();
  j.voltaAplicar();
  assert.notEqual(j.personagem().seed, seed0, 'seed novo');
  const idade = j.personagem().age;
  j.ageUp(); j.fechar();
  assert.equal(j.personagem().age, idade + 1);
  assert.equal(j.voltaDisponivel(), true);
});

test('0.45 voltar desfaz o que foi feito depois de avançar', () => {
  const j = jogo();
  j.ageUp(); j.fechar();
  const p = j.personagem();
  p.m = 1; p.flags.teste = 1;
  j.voltaAplicar();
  assert.notEqual(j.personagem().m, 1);
  assert.equal(j.personagem().flags.teste, undefined);
});

test('0.45 o botão abre uma confirmação antes de voltar', () => {
  const j = jogo();
  j.ageUp(); j.fechar();
  const idade = j.personagem().age;
  assert.ok(j.voltarNoTempo());
  assert.ok(!/NaN|undefined/.test(j.el('mx').textContent), 'texto da confirmação: ' + j.el('mx').textContent);
  assert.match(j.el('mx').textContent, new RegExp('voltar para ' + (j.year() - 1)));
  const botoes = j.mc().map(b => b.textContent);
  assert.ok(botoes.some(t => /Voltar no tempo/.test(t)) && botoes.some(t => /Ficar no presente/.test(t)), botoes.join('|'));
  j.mc().find(b => /Ficar no presente/.test(b.textContent)).onclick();
  assert.equal(j.personagem().age, idade, 'ficar no presente não muda nada');
});

test('0.45 a cópia de outra vida nunca é usada', () => {
  const j = jogo();
  j.ageUp(); j.fechar();
  assert.equal(j.voltaDisponivel(), true);
  j.carregar({ age: 30, vivo: true, nome: 'Outra Pessoa', g: 'F', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed: 5,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 10, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [], log: [{ a: 30, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1 });
  assert.equal(j.voltaDisponivel(), false);
});
