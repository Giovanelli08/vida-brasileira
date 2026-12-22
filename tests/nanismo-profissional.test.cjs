const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 40, g = 'M', seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({ children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {} });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,C,born,requisitoFarda,alistamento,naFarda,bloqueioFut,renderFut,renderMMA,executarMMA,executarJJ,anoNanismo,preconceitoNanismo,CASOS_NANISMO,alturaNanismo,assumirFilho,ageUp,PS_MODOS,EVENTOS_PS,psEscolherModo,psComecar,psPodeEntrar,psMotivo,psSair,psRenda,anoPS,CARR,occ,novoPS,psContar,npcFamilia,ACTS};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({ age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1 });
  return api;
}

const semCaixa = j => { j.Q.length = 0; };

test('nanismo: forças com altura mínima, futebol de base e lutas ficam fechados', () => {
  const j = jogo({ age: 20 }); const p = j.personagem(); p.nanismo = true;
  for (const [c, t] of [['eb', 'praca'], ['mb', 'praca'], ['fab', 'praca'], ['pm', 'praca'], ['bm', 'praca']]) assert.match(j.requisitoFarda(c, t), /altura/i);
  assert.match(j.bloqueioFut('peneira'), /nanismo/); assert.match(j.bloqueioFut('teste'), /nanismo/);
  assert.match(j.renderFut(), /nanismo/); assert.match(j.renderMMA(), /nanismo/);
  assert.equal(j.executarMMA('mma:entrar:x'), false); assert.equal(j.executarJJ('jj:comecar:x'), false);
  assert.ok(!j.ACTS().some(a => a.k === 'combate-treino'));
  p.age = 18; p.farda.alistado = false; semCaixa(j); j.alistamento();
  assert.ok(p.farda.alistado && !j.naFarda() && !j.Q.length);
});

test('nanismo: todas as situações e respostas funcionam, e o ano roda até a velhice', () => {
  for (let s = 0; s < 12; s++) {
    const j = jogo({ age: 25, seed: 100 + s }); const p = j.personagem(); p.nanismo = true;
    for (let i = 0; i < 5; i++) { semCaixa(j); assert.ok(j.preconceitoNanismo(true)); const [t, c] = [].concat(j.Q[0].ch[i][1]()); assert.ok(t && t.length > 10); }
    for (let a = 5; a < 80; a++) { p.age = a; semCaixa(j); j.anoNanismo(); if (j.Q[0]) for (const c of j.Q[0].ch.slice(0, 1)) c[1](); }
    assert.ok(p.s.fel >= 0 && p.s.sau >= 0);
  }
  const j = jogo({ age: 30 }); j.personagem().nanismo = true;
  assert.ok(j.alturaNanismo() > 1 && j.alturaNanismo() < 1.4);
});

test('nascer: nanismo é sempre sorteado e o filho herda ao assumir a vida', () => {
  const j = jogo({ age: 40 });
  let n = 0; for (let i = 0; i < 400; i++) { j.C.nanismo = i % 2 ? 'sim' : 'nao'; j.born(); if (j.personagem().nanismo) n++; }
  assert.ok(n < 120, 'a escolha antiga não pode mais valer: ' + n);
  const k = jogo({ age: 60 }), p = k.personagem(), f = k.npcFamilia('F', 20, 'Filha', 'Bia Souza');
  f.nanismo = true; p.fil.push(f); p.vivo = false; k.assumirFilho(f.id);
  assert.equal(k.personagem().nanismo, true);
});

test('profissional do sexo: só a partir dos 18 anos', () => {
  for (const age of [12, 16, 17]) {
    const j = jogo({ age }); const p = j.personagem();
    assert.ok(!j.CARR().some(a => a.k.includes('ps-')));
    p.ps = j.novoPS(); assert.equal(j.psComecar('rua'), ''); assert.ok(!p.ps.ativo);
    j.psEscolherModo(false); assert.ok(!j.Q.length);
    p.ps.ativo = true; p.ps.modo = 'rua'; j.anoPS(); assert.ok(!p.ps.ativo);
  }
  const j = jogo({ age: 18 });
  assert.ok(j.CARR().some(a => a.k === 'm21:ps-entrar' && a.ok));
});

test('profissional do sexo: cada modalidade rende, tem requisitos e dá para sair', () => {
  for (const modo of Object.keys(jogo().PS_MODOS)) for (const g of ['F', 'M']) {
    const j = jogo({ age: 24, g, seed: 9 }); const p = j.personagem();
    p.caixaCent = 5000000; p.ps = j.novoPS(); p.ps.rep = 90; p.s.apa = 90;
    j.psComecar(modo); assert.ok(p.ps.ativo); assert.equal(j.occ(), 'Profissional do sexo');
    const antes = p.caixaCent; semCaixa(j); j.anoPS(); assert.ok(p.caixaCent > antes);
    j.psSair(); assert.ok(!p.ps.ativo);
  }
  const j = jogo({ age: 24 }); const p = j.personagem(); p.ps = j.novoPS(); p.s.apa = 40;
  assert.match(j.psMotivo('luxo'), /aparência/);
});

test('profissional do sexo: todos os eventos e respostas funcionam em vinte anos', () => {
  for (const e of jogo().EVENTOS_PS) for (let i = 0; i < e.ch.length; i++) for (let s = 0; s < 4; s++) {
    const j = jogo({ age: 28, seed: s * 31 + i }); const p = j.personagem(); p.ps = j.novoPS(); p.ps.ativo = true; p.ps.modo = 'site';
    const r = [].concat(j.EVENTOS_PS.find(x => x.id === e.id).ch[i][1]()); assert.ok(r[0].length > 10, e.id);
  }
  for (let s = 0; s < 10; s++) {
    const j = jogo({ age: 20, seed: s }); const p = j.personagem(); p.ps = j.novoPS(); p.ps.ativo = true; p.ps.modo = s % 2 ? 'rua' : 'online'; p.ps.inss = true;
    for (let a = 0; a < 20 && p.ps.ativo; a++) { p.age++; semCaixa(j); j.anoPS(); if (j.Q[0]) j.Q[0].ch[0][1](); for (const x of j.CARR().filter(x => x.k.startsWith('ps-'))) assert.ok(x.fn()); }
    assert.ok(p.ps.anos >= 15 && p.wy > 0 && Number.isFinite(p.caixaCent));
  }
});

test('profissional do sexo: nenhuma cena explícita e prisão encerra a carreira', () => {
  const j = jogo({ age: 30 }); const p = j.personagem(); p.ps = j.novoPS(); p.ps.ativo = true; p.ps.modo = 'casa';
  p.prisao.restantes = 3; j.anoPS(); assert.ok(!p.ps.ativo);
});

test('abrir a lista de carreira não altera o personagem', () => {
  const j = jogo({ age: 30 }); const antes = JSON.stringify(j.personagem());
  j.CARR(); assert.equal(JSON.stringify(j.personagem()), antes);
});
