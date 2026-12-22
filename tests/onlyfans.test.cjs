const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// compila o jogo uma vez só; cada teste ganha um contexto novo
const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,Q,next,executarAcao,occ,npcFamilia,renderOF,novoOF,ofComecar,ofPostar,ofFechar,ofPublico,ofLiquido,anoOF,ACOES_OF,EVENTOS_OF,OF_ESTILOS,OF_PRECOS,criarContas,infoEvento,carregar:p=>{P=migrate(p)},mostrar:sh=>{sheet=sh;renderSheet(true);return document.getElementById('acts').innerHTML}};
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
const pagina = (o = {}, est = 'sensual', rosto = true, preco = 'medio') => { const j = rico(o); j.personagem().of = j.novoOF(); j.ofComecar(est, rosto, preco); return j; };

test('OnlyFans: só maiores de 18, pela subaba de prostituição', () => {
  for (const age of [12, 17]) { const j = jogo({ age }); const p = j.personagem(); assert.equal(j.executarAcao('of:abrir'), false); assert.equal(j.renderOF(), ''); p.of = j.novoOF(); assert.equal(j.ofComecar('fitness', true, 'medio'), ''); assert.ok(!p.of.ativo); p.of.ativo = true; for (const a of j.ACOES_OF) assert.equal(j.executarAcao('of:' + a.k), false); j.anoOF(); assert.ok(!p.of.ativo); }
  const j = rico(); j.executarAcao('carr:of'); assert.ok(j.mostrar('c').includes('of:abrir'));
  assert.ok(j.executarAcao('of:abrir')); responde(j); limpa(j); assert.ok(j.personagem().of.ativo && j.personagem().of.assin > 0); assert.match(j.occ(), /OnlyFans/);
});

test('OnlyFans: no máximo 3 publicações por formato, taxa de 20% e preço', () => {
  const j = pagina(); const p = j.personagem();
  for (const f of ['fotos', 'video', 'live']) { for (let i = 0; i < 3; i++) { assert.ok(j.executarAcao('of:' + f)); limpa(j); } assert.equal(j.executarAcao('of:' + f), false); }
  p.of.agencia = false; p.of.imposto = false; p.of.assin = 100; p.of.eng = 50; p.of.preco = 'medio'; assert.equal(j.ofLiquido(), 48000);
  p.of.agencia = true; assert.ok(j.ofLiquido() < 48000);
});

test('OnlyFans: todas as ações e eventos respondem', () => {
  const b = jogo();
  for (const g of ['F', 'M']) for (const a of b.ACOES_OF) for (let s = 0; s < 3; s++) {
    const j = pagina({ g, seed: s * 17 + 2 }); const p = j.personagem(); if (a.k === 'derrubar') p.of.vazou = 1; if (a.k === 'par') p.par = j.npcFamilia('F', 27, 'Namorada', 'Rita Lima'); if (a.k === 'familia') p.pais.push(j.npcFamilia('F', 50, 'Mãe', 'Ana Lima'));
    if (a.k === 'divulgar') { assert.equal(j.executarAcao('of:divulgar'), false); continue; }
    assert.equal(j.executarAcao('of:' + a.k), true, a.k); responde(j, n => s % n); j.renderOF();
  }
  for (const e of b.EVENTOS_OF) for (let i = 0; i < e.ch.length; i++) for (let s = 0; s < 4; s++) { const j = pagina({ seed: s + i * 5 }); const r = j.EVENTOS_OF.find(x => x.id === e.id).ch[i][1](); assert.ok(r[0].length > 10); assert.ok(j.personagem().of.assin >= 0); assert.equal(j.infoEvento(e.t, e.x).cat, 'carreira'); }
});

test('OnlyFans: quinze anos de página, com ganhos dentro do razoável', () => {
  const ganhos = [];
  for (let s = 0; s < 16; s++) {
    const est = ['fitness', 'sensual', 'adulto'][s % 3], j = pagina({ seed: s * 313 + 5 }, est, s % 2 === 0, ['barato', 'medio', 'caro'][s % 3]); const p = j.personagem(), c0 = p.caixaCent; limpa(j);
    for (let a = 0; a < 15 && p.of.ativo; a++) { p.used = []; p.s.sau = 80; for (const k of ['fotos', 'video', 'marca', 'chat', 'descanso']) { j.executarAcao('of:' + k); limpa(j); } p.age++; j.anoOF(); responde(j, n => (s + a) % n); limpa(j); j.renderOF(); for (const k of ['qual', 'eng', 'priv', 'des']) assert.ok(p.of[k] >= 0 && p.of[k] <= 100); assert.ok(Number.isInteger(p.of.assin)); }
    ganhos.push(Math.round(p.of.total / Math.max(1, p.of.anos)));
  }
  console.log('ganho por ano', ganhos.join(' ')); assert.ok(Math.max(...ganhos) < 200000 && Math.min(...ganhos) > 1000);
});
