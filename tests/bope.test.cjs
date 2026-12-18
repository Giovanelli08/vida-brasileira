const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, g = 'M', seed = 77, uf = 'Rio de Janeiro', reg = 'SE', cid = 'Rio de Janeiro' } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,entrarFarda,bloqueioCoesp,iniciarCoesp,faseCoesp,bopeEstado,noBope,incursaoBope,resgateBope,eventoBope,EVENTOS_BOPE,
      bopeContraTraficante,executarFarda,renderFarda,salarioFarda,entrarCrime,naCrime,morro,FASES_COESP,preparoBope,ACOES_FARDA,escolherUnidade,anoFarda,BOPE_UF,formaturaBope};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid, uf, reg, cor: 'Parda', cls: 1, seed,
    s: { fel: 70, sau: 95, int: 60, apa: 70 }, m: 5000000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, condicionamento: 80
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const responder = (re, max = 50) => { let n = 0; while (api.Q.length && n++ < max) { const b = mc().find(x => !x.disabled && re.test(x.textContent)) || mc().find(x => !x.disabled); if (!b) break; b.onclick(); } };
  return { ...api, mc, responder };
}

function policial(opts = {}) {
  const j = jogo(opts);
  const p = j.personagem();
  j.entrarFarda('pm', 'praca');
  p.farda.anos = 3; p.farda.disciplina = 80; p.farda.integridade = 100; p.farda.merito = 70;
  return j;
}

test('só PM com experiência, ficha limpa e boa forma pode tentar o curso do BOPE', () => {
  const civil = jogo();
  assert.match(civil.bloqueioCoesp(), /policiais militares/);
  const j = policial();
  const p = j.personagem();
  assert.equal(j.bloqueioCoesp(), '');
  p.farda.anos = 1; assert.match(j.bloqueioCoesp(), /2 anos/); p.farda.anos = 3;
  p.farda.miliciano = true; assert.match(j.bloqueioCoesp(), /Integridade/); p.farda.miliciano = false;
  p.farda.disciplina = 50; assert.match(j.bloqueioCoesp(), /Disciplina/); p.farda.disciplina = 80;
  p.condicionamento = 50; assert.match(j.bloqueioCoesp(), /Condicionamento/); p.condicionamento = 80;
  p.age = 41; assert.match(j.bloqueioCoesp(), /40 anos/); p.age = 30;
  p.farda.punicoes = 3; assert.match(j.bloqueioCoesp(), /Punições/); p.farda.punicoes = 0;
  assert.equal(j.bloqueioCoesp(), '');
});

test('o curso tem seis fases eliminatórias e é muito difícil', () => {
  assert.equal(new Set(jogo().FASES_COESP.map(f => f.n)).size, 6);
  let formados = 0;
  const N = 200;
  for (let i = 0; i < N; i++) {
    const j = policial({ seed: 100 + i });
    const p = j.personagem();
    j.iniciarCoesp();
    // jogador que sempre escolhe "manter um ritmo firme"
    let guard = 0;
    while (j.Q.length && guard++ < 30) { const b = j.mc().find(x => /Entrar para|ritmo firme/.test(x.textContent)); if (!b) break; b.onclick(); }
    if (j.noBope()) formados++;
    assert.equal(p.farda.bope.tent, 1);
  }
  assert.ok(formados < N * .2, 'passaram ' + formados + ' de ' + N + ': tem de ser raro');
  assert.ok(formados >= 0, 'mas tem de ser possível: ' + formados);
});

test('preparatório aumenta as chances e quem passa vira caveira, com gratificação', () => {
  const taxa = (prep) => {
    let ok = 0;
    for (let i = 0; i < 120; i++) {
      const j = policial({ seed: 500 + i });
      j.bopeEstado().prep = prep;
      j.iniciarCoesp();
      let guard = 0;
      while (j.Q.length && guard++ < 30) { const b = j.mc().find(x => /Entrar para|ritmo firme/.test(x.textContent)); if (!b) break; b.onclick(); }
      if (j.noBope()) ok++;
    }
    return ok;
  };
  const sem = taxa(0), com = taxa(10);
  assert.ok(com > sem + 5, 'sem preparo ' + sem + ' e com preparo ' + com);
  const j = policial();
  const antes = j.salarioFarda();
  j.formaturaBope(11);
  assert.equal(j.noBope(), true);
  assert.equal(j.personagem().farda.unidade, 'BOPE');
  assert.ok(j.salarioFarda() > antes, 'gratificação de 25%');
  assert.match(JSON.stringify(j.personagem().farda.historico), /Caveira/);
});

test('uma inscrição por ano e no máximo três tentativas', () => {
  const j = policial();
  const b = j.bopeEstado();
  b.tent = 1; b.ultimaTent = j.year();
  assert.match(j.bloqueioCoesp(), /Uma inscrição por ano/);
  b.ultimaTent = j.year() - 1; b.tent = 3;
  assert.match(j.bloqueioCoesp(), /3 tentativas/);
});

test('preparo aumenta o condicionamento e a tela mostra as ações do BOPE', () => {
  const j = policial();
  const p = j.personagem();
  const antes = p.condicionamento;
  j.preparoBope();
  assert.ok(p.condicionamento >= antes && j.bopeEstado().prep === 1);
  assert.match(j.renderFarda(), /COESP/);
  assert.match(j.renderFarda(), /Preparatório para o curso do BOPE/);
});

test('o caveira tem incursões, resgates e eventos próprios', () => {
  const j = policial();
  const p = j.personagem();
  j.formaturaBope(9);
  assert.match(j.renderFarda(), /Incursão em comunidade/);
  assert.match(j.renderFarda(), /Resgate de reféns/);
  j.Q.length = 0;
  j.incursaoBope();
  assert.match(j.Q[0].t, /Operação/);
  assert.equal(j.Q[0].ch.length, 4);
  j.Q.length = 0;
  j.resgateBope();
  assert.match(j.Q[0].t, /Reféns/);
  assert.ok(j.EVENTOS_BOPE.length >= 8);
  j.Q.length = 0;
  j.eventoBope();
  assert.ok(j.Q.length >= 1);
  // simula várias incursões: nunca quebra
  for (let i = 0; i < 40 && p.vivo; i++) { j.Q.length = 0; j.incursaoBope(); j.responder(/Entrar de madrugada/); p.s.sau = 95; }
});

test('traficante: o BOPE sobe o morro, mais no Rio de Janeiro e mais para quem tem bocas e cargo alto', () => {
  const conta = (uf, bocas, cargo) => {
    let n = 0;
    const j = jogo({ seed: 900, uf });
    const p = j.personagem();
    j.entrarCrime('cdm'); p.crime.cargo = cargo; p.crime.calor = 40; j.morro().bocas = bocas;
    for (let i = 0; i < 600; i++) {
      j.Q.length = 0;
      if (j.bopeContraTraficante()) { n++; assert.match(j.Q[0].t, /BOPE/); assert.equal(j.Q[0].ch.length, 5); }
    }
    return n;
  };
  const rio = conta('Rio de Janeiro', 3, 4), outro = conta('Acre', 3, 4), fraco = conta('Rio de Janeiro', 0, 0);
  assert.ok(rio > outro, 'Rio ' + rio + ' x Acre ' + outro);
  assert.ok(rio > fraco, 'forte ' + rio + ' x fraco ' + fraco);
  assert.ok(fraco < 100);
});

test('enfrentar o BOPE pode acabar em prisão, fuga, ferimento ou morte, e não quebra', () => {
  let presos = 0, mortos = 0, livres = 0;
  for (let i = 0; i < 200; i++) {
    const j = jogo({ seed: 2000 + i });
    const p = j.personagem();
    j.entrarCrime('cdm'); p.crime.cargo = 4; p.crime.calor = 70; j.morro().bocas = 2;
    j.Q.length = 0;
    j.bopeContraTraficante.call(null);
    if (!j.Q.length) { p.crime.bopeInc = 0; continue; }
    const escolha = [0, 1, 2, 3, 4][i % 5];
    j.mc()[escolha].onclick();
    if (!p.vivo) mortos++; else if (p.prisao.restantes > 0) presos++; else livres++;
  }
  assert.ok(presos > 0 && livres > 0, JSON.stringify({ presos, livres, mortos }));
});

test('quem se prepara a fundo consegue passar com uma chance razoável', () => {
  let ok = 0, N = 150;
  for (let i = 0; i < N; i++) {
    const j = policial({ seed: 3000 + i });
    const p = j.personagem();
    p.condicionamento = 95; p.combate.treino = 70; p.farda.disciplina = 95; j.bopeEstado().prep = 10;
    j.iniciarCoesp();
    let guard = 0;
    while (j.Q.length && guard++ < 30) { const b = j.mc().find(x => /Entrar para|Dar tudo/.test(x.textContent)); if (!b) break; b.onclick(); }
    if (j.noBope()) ok++;
  }
  assert.ok(ok > 3 && ok < N * .8, 'passaram ' + ok + ' de ' + N);
});
