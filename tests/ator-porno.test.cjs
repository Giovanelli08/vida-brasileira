const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// compila o jogo uma vez só; cada teste ganha um contexto novo
const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,next,executarAcao,occ,CARR,entrarFarda,renderPS,renderPorno,novoPorno,novoPS,anoPorno,anoPS,pnEntrar,pnSair,pnFilmar,pnPropostas,pnRestam,ACOES_PORNO,EVENTOS_PORNO,PN_ESTUDIOS,entrarFrente,chegadaInvasao,npcFamilia,mostrar:(sh)=>{sheet=sh;renderSheet(true);return document.getElementById('acts').innerHTML}};
  }`);
const programa = new vm.Script(setup);

function jogo({ age = 40, g = 'M', seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({ children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {} });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  programa.runInNewContext(ctx);
  const api = ctx.api;
  api.carregar({ age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1 });
  return api;
}

const limpa = j => { j.Q.length = 0; j.next(); };
// responde às caixas da fila com a opção escolhida (e sai dos minigames)
const responde = (j, esc = () => 0) => { let n = 0; while (j.Q.length && n++ < 60 && j.personagem().vivo) { const c = j.Q.shift(); if (!c.ch.length) continue; const ops = c.ch.filter(o => !(typeof o[2] === 'function' && o[2]())); ops[esc(ops.length) % ops.length][1](); } };

const rico = (o = {}) => { const j = jogo({ age: 26, ...o }); j.personagem().caixaCent = 90000000; return j; };
const estreia = (o = {}) => { const j = rico(o); const p = j.personagem(); p.porno = j.novoPorno(); j.pnEntrar('Nome Teste', false); return j; };

test('subaba: só aparece aos 18 anos e a prostituição saiu da aba Trabalho', () => {
  const m = jogo({ age: 17 }); m.executarAcao('carr:trab'); assert.ok(!m.mostrar('c').includes('Prostituição')); assert.equal(m.renderPS(), ''); assert.equal(m.renderPorno(), '');
  m.executarAcao('carr:porno'); assert.ok(!/teste de elenco/i.test(m.mostrar('c')));
  const j = rico(); j.executarAcao('carr:trab'); const trab = j.mostrar('c');
  assert.ok(trab.includes('carr:ps') && !trab.includes('m21:ps-entrar'));
  j.executarAcao('carr:ps'); assert.ok(j.mostrar('c').includes('m21:ps-entrar'));
  j.executarAcao('carr:porno'); assert.ok(j.mostrar('c').includes('porno:entrar'));
});

test('pornô: menores não entram por nenhum caminho', () => {
  for (const age of [10, 15, 17]) {
    const j = jogo({ age }); const p = j.personagem(); p.porno = j.novoPorno();
    assert.equal(j.executarAcao('porno:entrar'), false); assert.equal(j.pnEntrar('X', false), ''); assert.ok(!p.porno.ativo);
    p.porno.ativo = true; for (const a of j.ACOES_PORNO) assert.equal(j.executarAcao('porno:' + a.k), false); j.anoPorno(); assert.ok(!p.porno.ativo && !j.Q.length);
  }
});

test('pornô: teste, exames, limite anual e estúdio sério', () => {
  const j = rico(); const p = j.personagem();
  assert.ok(j.executarAcao('porno:entrar')); responde(j); limpa(j); assert.ok(p.porno.ativo); assert.match(j.occ(), /porn/);
  p.porno.fama = 40; j.executarAcao('porno:gravar');
  for (const c of j.Q[0].ch.slice(0, -1)) if (/Tropical|Veludo/.test(c[0])) assert.ok(c[2]());
  limpa(j); p.porno.exame = 2027 + 100;
  for (let i = 0; i < 4; i++) { const o = j.pnPropostas()[0]; o.alerta = false; const r = j.pnFilmar(o); assert.match(r[0], /Nota/); }
  assert.equal(j.pnRestam(), 0); assert.equal(j.executarAcao('porno:gravar'), false); assert.equal(p.porno.filmes.length, 4);
  j.entrarFarda('pm', 'praca'); j.anoPorno(); assert.ok(!p.porno.ativo);
});

test('pornô: todas as ações e respostas funcionam', () => {
  const b = jogo();
  for (const g of ['F', 'M']) for (const a of b.ACOES_PORNO) for (let s = 0; s < 4; s++) {
    const j = estreia({ g, seed: s * 71 + 3 }); const p = j.personagem(), n = p.porno; Object.assign(n, { fama: 70, rep: 80, tec: 70, anos: 4, exame: 9999, roy: 900 });
    n.filmes.push({ n: 'A', ano: 2026, est: 'veludo', nota: 70 }, { n: 'B', ano: 2026, est: 'veludo', nota: 60 });
    if (['produzir', 'vender'].includes(a.k)) n.produtora = { n: 'X Filmes', etica: 90, filmes: 2, ano: 2026 };
    if (a.k === 'retirar') n.ativo = false; if (a.k === 'par') { p.par = j.npcFamilia('F', 26, 'Namorada', 'Rita Lima'); } if (a.k === 'familia') p.pais.push(j.npcFamilia('F', 50, 'Mãe', 'Ana Lima'));
    limpa(j); if (a.k === 'divulgar' && !p.social?.ativo) continue;
    assert.equal(j.executarAcao('porno:' + a.k), true, a.k); responde(j, x => s % x); j.renderPorno();
    for (const k of ['fama', 'rep', 'tec', 'lim', 'des']) assert.ok(n[k] >= 0 && n[k] <= 100);
  }
  for (const e of b.EVENTOS_PORNO) for (let i = 0; i < e.ch.length; i++) for (let s = 0; s < 3; s++) { const j = estreia({ seed: s + i * 9 }); const r = j.EVENTOS_PORNO.find(x => x.id === e.id).ch[i][1](); assert.ok(r[0].length > 10); }
});

test('pornô: vinte e cinco anos de carreira, prêmios, contrato e vida depois', () => {
  let premios = 0;
  for (let s = 0; s < 25; s++) {
    const j = estreia({ seed: s * 997 + 1, g: s % 2 ? 'F' : 'M' }); const p = j.personagem(), n = p.porno; limpa(j);
    for (let a = 0; a < 25; a++) {
      p.s.sau = 80; p.used = [];
      for (const k of ['exame', 'limites', 'curso', 'contrato', 'descanso']) { if (j.executarAcao('porno:' + k)) responde(j); limpa(j); }
      for (let q = 0; q < 3 && j.executarAcao('porno:gravar'); q++) { responde(j); limpa(j); }
      p.age++; j.anoPorno(); responde(j, x => (s + a) % x); limpa(j); j.renderPorno(); assert.ok(Number.isFinite(p.caixaCent));
      if (a === 18) { j.pnSair(); assert.ok(!n.ativo && !n.contrato); }
    }
    premios += n.premios.length; assert.ok(n.filmes.length <= 40 && n.anos >= 15);
  }
  assert.ok(premios > 10, 'premios ' + premios);
});
