const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 10, int = 55, sch = 'pública', escola = null, seed = 4242, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,anoEscola,anoFaculdade,matricular,novaEscola,estudosFacts,eventoEstudos,EVENTOS_ESTUDOS,CURSOS,CARR,migrate,notasEnem,renderSheet};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g: 'F', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 0, casaP: 1, study: 0,
    sch, ...(escola ? { escola } : {}), ...extra
  });
  return api;
}
const t3 = { contagem: { estudo: 3 } }, t0 = { contagem: { estudo: 0 } };

test('boletim: seis matérias, média e aprovação de quem se dedica', () => {
  const j = jogo({ int: 100, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 3 } });
  const p = j.personagem();
  j.anoEscola(t3);
  const b = p.escola.boletins.at(-1);
  assert.equal(b.notas.length, 6);
  assert.ok(b.aprovado && b.media >= 5);
  assert.equal(p.escola.serie, 4);
});

test('reprovação existe: quem não estuda e tem pouca nota repete o ano, e o conselho aprova depois de duas', () => {
  let reprovou = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const j = jogo({ int: 0, seed: seed * 31, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 5 } });
    j.personagem().s.fel = 20;
    j.anoEscola(t0);
    if (j.personagem().escola.serie === 5) reprovou++;
  }
  assert.ok(reprovou >= 45, 'reprovou ' + reprovou + ' de 60');
  const j = jogo({ int: 0, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 5, reprovNivel: 2 } });
  j.personagem().s.fel = 20;
  j.anoEscola(t0);
  assert.equal(j.personagem().escola.serie, 6, 'conselho de classe aprova');
});

test('fim do fundamental abre a escolha do caminho no ensino médio', () => {
  const j = jogo({ int: 100, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 9 } });
  const p = j.personagem();
  j.anoEscola(t3);
  assert.equal(p.escola.nivel, 'medio');
  assert.equal(p.escola.serie, 1);
  assert.equal(p.ed, 1);
  assert.match(j.Q[0].t, /Ensino médio: qual caminho/);
  assert.equal(j.Q[0].ch.length, 4);
  j.Q[0].ch[1][1]();
  assert.equal(p.escola.tecnico, 'Informática');
  assert.ok(p.habilidades.software >= 20);
});

test('fim do ensino médio: formatura, ensino médio completo e pergunta sobre o ENEM', () => {
  const j = jogo({ age: 17, int: 100, escola: { ...jogo().novaEscola(), nivel: 'medio', serie: 3 } });
  const p = j.personagem();
  j.anoEscola(t3);
  assert.equal(p.ed, 2);
  assert.equal(p.sch, null);
  assert.ok(j.Q.some(q => q.t === 'Fim do ensino médio'));
  assert.ok(p.escola.mediaMedio > 0);
});

test('a média do ensino médio entra na nota do ENEM', () => {
  const media = (mm) => { let s = 0; for (let i = 0; i < 200; i++) { const j = jogo({ age: 18, int: 55, sch: null, seed: 900 + i, escola: { ...jogo().novaEscola(), mediaMedio: mm } }); s += j.notasEnem().media; } return s / 200; };
  assert.ok(media(9) > media(5) + 25);
});

test('faculdade: semestres, CR, TCC e formatura chegam ao fim', () => {
  const j = jogo({ age: 18, int: 100, sch: null, extra: { ed: 2 } });
  const p = j.personagem();
  j.matricular('Pedagogia', 'fed');
  for (let ano = 0; ano < 8 && p.fac; ano++) {
    j.anoFaculdade(t3);
    while (j.Q.length) { const q = j.Q[0]; j.Q.shift(); if (q.t === 'Defesa do TCC') q.ch[0][1](); else if (q.t === 'Colação de grau') q.ch[1][1](); }
  }
  assert.equal(p.fac, null, 'a faculdade acabou');
  assert.equal(p.ed, 3);
  assert.equal(p.cur, 'Pedagogia');
});

test('faculdade nunca é eterna: reprovando sempre, o aluno é jubilado no prazo máximo', () => {
  const j = jogo({ age: 18, int: 0, sch: null, extra: { ed: 2 } });
  const p = j.personagem();
  p.s.fel = 20; p.s.sau = 20;
  j.matricular('Medicina', 'fed');
  let anos = 0;
  while (p.fac && anos < 30) { j.anoFaculdade(t0); j.Q.length = 0; anos++; }
  assert.equal(p.fac, null);
  assert.equal(p.ed, 2, 'sem diploma');
  assert.ok(anos <= 9, 'jubilado em ' + anos + ' anos');
  assert.ok(p.educacao.some(e => e.tipo === 'Jubilamento'));
});

test('fatos da ficha mostram série, boletim e semestres', () => {
  const j = jogo({ escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 4 } });
  assert.ok(j.estudosFacts().some(([k, v]) => k === 'Escola' && /4º ano do fundamental/.test(v)));
  const j2 = jogo({ age: 19, sch: null, extra: { ed: 2 } });
  j2.matricular('Direito', 'prouni');
  const f = j2.estudosFacts();
  assert.ok(f.some(([k, v]) => k === 'Semestres' && /0 de 10/.test(v)));
  assert.ok(f.some(([k]) => k === 'Prazo máximo'));
});

test('save antigo ganha dados de escola e faculdade', () => {
  const j = jogo({ age: 12, escola: null });
  assert.equal(j.personagem().escola.nivel, 'fund');
  assert.equal(j.personagem().escola.serie, 7);
  const k = jogo({ age: 20, sch: null, extra: { ed: 2, fac: { c: 'Direito', y: 2, pay: 'fed', anoInicio: 2040, resultado: 40 } } });
  assert.equal(k.personagem().fac.sem, 4);
  assert.equal(k.personagem().fac.periodo, 4);
});

test('eventos de escola só para estudantes e de faculdade só para universitários', () => {
  const ev = j => { for (let i = 0; i < 60; i++) { j.personagem().eventosVida = {}; if (j.eventoEstudos()) return j.Q.pop().x; } return null; };
  assert.ok(ev(jogo({ age: 12, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 7 } })));
  assert.equal(ev(jogo({ age: 30, sch: null })), null);
  const u = jogo({ age: 19, sch: null, extra: { ed: 2 } }); u.matricular('Direito', 'fed');
  assert.ok(ev(u));
});

test('há ações de escola e de faculdade na aba Carreira', () => {
  const j = jogo({ age: 13, escola: { ...jogo().novaEscola(), nivel: 'fund', serie: 8 } });
  const ks = j.CARR().map(x => x.k);
  for (const k of ['reforco', 'gremio', 'olimpiada', 'colar', 'matar']) assert.ok(ks.includes(k), k);
  const u = jogo({ age: 20, sch: null, extra: { ed: 2 } }); u.matricular('Direito', 'fed'); u.personagem().fac.y = 1;
  const ku = u.CARR().map(x => x.k);
  assert.ok(ku.includes('estagio') && ku.includes('ic'));
});
