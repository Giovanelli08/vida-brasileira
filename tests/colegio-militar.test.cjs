const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,PROVAS_MIL,TURMAS_CM,MAT_MIL,QUEST_NUM,QUEST_FIXAS,EVENTOS_CM,EVENTOS_ACAD,FASES_ACAD,CORPORACOES,questaoMil,notaMil,pesoPrep,bloqueioProva,iniciarProva,resultadoProva,entrarConcurso,
      bloqueioPedirCM,pedirColegioMilitar,matricularCM,noCM,sairCM,anoColegio,anoEscola,concluirMedio,eventoCM,executarAcao,renderFarda,anoFarda,nomePosto,exigenciaPromocao,naFarda,formarFaculdade,
      alistamento,pausarEscola,retomarEscola,acoesPessoa,prepararNPC,estudosFacts,CARR,ageUp,person,entrarFarda,sairFarda,MIL,PATAMARES_FARDA,nivelFarda,FUNCOES_INV,novaEscola,setAba:v=>{carreiraAba=v},aba:()=>carreiraAba};}
`);
const script = new vm.Script(src);

function jogo({ age = 15, g = 'F', cls = 1, int = 60, seed = 7, sch = 'pública', nivel = 'medio', serie = 1, ed = 1, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { if (typeof c === 'string') this.textContent = (this.textContent || '') + c; else this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  script.runInNewContext(ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls, seed,
    s: { fel: 60, sau: 90, int, apa: 70 }, m: 50000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed, casaP: 1, sch,
    escola: { nivel, serie, reprov: 0, reprovNivel: 0, boletins: [], afin: {}, ano: {}, tecnico: '', mediaMedio: 0 }, ...extra
  });
  const p = api.personagem();
  p.pais = [['F', 'Mãe'], ['M', 'Pai']].map(([x, papel]) => Object.assign(api.prepararNPC(api.person(x, 42, cls, 'Parda'), 'Família'), { papel, rel: 80, confianca: 60, romance: 0, vivo: true, prof: 'x' }));
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const responder = certo => { // responde a prova inteira usando o gabarito das alternativas
    let n = 0;
    while (api.Q.length && /questão/.test(api.Q[0].t) && n++ < 12) {
      const q = api.Q[0], linha = q.x.split('\n').at(-1), l = q.ch;
      const fixa = Object.values(api.QUEST_FIXAS).flat().find(f => f[0] === linha);
      const i = fixa ? l.findIndex(c => c[0] === fixa[1]) : 0;
      mc()[certo ? i : (i + 1) % 4].onclick();
    }
    return n;
  };
  return { ...api, mc, clicar, responder, p, el: id => elements.get(id) };
}
const fechar = (j, n = 40) => { let i = 0; while (j.Q.length && i++ < n) { const b = j.mc().filter(b => !b.disabled && !/nova vida|rever a cena|filme da vida/i.test(b.textContent)).at(-1); if (!b) break; b.onclick(); } };
const encher = (p, v = 100) => { p.mil = { prep: { mat: v, fis: v, qui: v, por: v, ing: v, hum: v }, cm: null, formado: null, hist: [], ev: {} }; };

test('catálogo: os concursos famosos existem e cada um leva a um posto certo', () => {
  const j = jogo();
  assert.deepEqual(Object.keys(j.PROVAS_MIL).sort(), ['afa', 'cn', 'eam', 'eear', 'en', 'epcar', 'espcex', 'essa', 'ime', 'ita'].sort());
  for (const [k, e] of Object.entries(j.PROVAS_MIL)) {
    for (const m of Object.keys(e.w)) assert.ok(j.MAT_MIL[m], k + ' ' + m);
    if (e.trilha) {
      assert.equal(j.FASES_ACAD[k].length, e.anos, k);
      const posto = j.CORPORACOES[e.corp].trilhas[e.trilha].postos[e.posto];
      assert.match(posto, { espcex: /Aspirante/, afa: /Aspirante/, en: /Guarda-marinha/, essa: /3º Sargento/, eear: /3º Sargento/, eam: /Marinheiro/ }[k]);
    }
  }
});

test('questões: quatro alternativas distintas, uma certa, sem conta quebrada', () => {
  const j = jogo();
  for (const m of Object.keys(j.MAT_MIL)) for (const lv of [1, 2, 3]) for (let i = 0; i < 250; i++) {
    const q = j.questaoMil(m, lv);
    assert.equal(q.ops.length, 4, q.q); assert.equal(new Set(q.ops.map(o => o[0])).size, 4, q.q + JSON.stringify(q.ops));
    assert.equal(q.ops.filter(o => o[1]).length, 1); assert.ok(!/NaN|undefined|\d,\d{4}/.test(q.q + q.ops.map(o => o[0]).join(' | ')), q.q + q.ops);
  }
  // confere o gabarito de alguns tipos pela conta
  for (let i = 0; i < 400; i++) {
    const q = j.questaoMil('mat', 1), c = +q.ops.find(o => o[1])[0].replace(/ .*/, '').replace(',', '.'), n = q.q.match(/\d+/g).map(Number);
    if (/^Quanto é/.test(q.q)) assert.equal(c, n[0] * n[1] / 100);
    if (/^Se /.test(q.q)) assert.equal(n[0] * c + n[1], n[2]);
    if (/área/.test(q.q)) assert.equal(c, n[0] * n[1]);
  }
});

test('pedir aos pais: precisa de escola, série e responsável; aprovação leva à escolha do colégio', () => {
  assert.match(jogo({ age: 8, nivel: 'fund', serie: 3, ed: 0 }).bloqueioPedirCM(), /6º ano/);
  assert.match(jogo({ serie: 3 }).bloqueioPedirCM(), /último ano/);
  const s = jogo(); s.p.pais = []; s.p.familia = []; assert.match(s.bloqueioPedirCM(), /responsável/);
  let sim = 0, nao = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const j = jogo({ age: 12, nivel: 'fund', serie: 6, ed: 0, seed });
    assert.equal(j.bloqueioPedirCM(), '');
    j.executarAcao('cm:pedir'); j.clicar(/sonho/);
    if (/Qual colégio/.test(j.Q[0].t)) {
      sim++;
      assert.ok(j.mc().some(b => /Colégio Militar do Recife/.test(b.textContent)));
      assert.ok(j.mc().find(b => /particular/.test(b.textContent)).disabled, 'sem dinheiro nem nota não há particular');
      j.clicar(/Colégio Militar do Recife/); assert.equal(j.responder(true), 3);
      fechar(j);
    } else { nao++; j.clicar(/ano que vem/); assert.equal(j.p.sch, 'pública'); }
    assert.match(j.bloqueioPedirCM(), /Feito|já está/);
  }
  assert.ok(sim > 10 && nao > 1, sim + '/' + nao);
  // sem pais, um parente faz a matrícula
  const o = jogo(); o.p.pais = []; o.p.familia = [Object.assign(o.prepararNPC(o.person('F', 60, 1, 'Parda'), 'Família'), { papel: 'Avó materno', vivo: true, rel: 90 })];
  assert.equal(o.bloqueioPedirCM(), '');
  // botão na ficha da mãe
  const k = jogo(); assert.ok(k.acoesPessoa(k.p.pais[0], 'fam').some(b => /colégio militar/.test(b[0])));
  assert.ok(!k.acoesPessoa(k.p.pais[0], 'amigos').some(b => /colégio militar/.test(b[0])));
});

test('colégio militar: preparo sobe todo ano, comportamento expulsa e a rotina funciona', () => {
  const j = jogo({ age: 12, nivel: 'fund', serie: 6, ed: 0, int: 70 });
  j.matricularCM('cm', 'Colégio Militar do Recife', false);
  assert.ok(j.noCM()); assert.equal(j.p.mil.cm.turma, 'fund');
  assert.ok(!j.CARR().some(a => a.k === 'colar')); assert.ok(j.CARR().some(a => a.k === 'cmaba'));
  for (const k of ['cm:taf', 'cm:ordem', 'cm:monitoria', 'cm:muro']) { const n = j.p.used.length; assert.equal(j.executarAcao(k), true, k); assert.equal(j.p.used.length, n + 1); assert.equal(j.executarAcao(k), false); }
  j.executarAcao('cm:simulado'); assert.equal(j.responder(true), 5); fechar(j);
  j.executarAcao('cm:estudo'); j.clicar(/Matemática/);
  for (let i = 0; i < 4; i++) j.anoColegio();
  assert.ok(j.pesoPrep(j.TURMAS_CM.fund.w) > 35, 'preparo ' + j.pesoPrep(j.TURMAS_CM.fund.w));
  assert.match(j.renderFarda(), /Rotina do colégio/); assert.match(j.estudosFacts()[0][1], /Colégio Militar do Recife/);
  // pausa e volta mantêm a matrícula
  j.pausarEscola(); assert.ok(!j.noCM()); j.retomarEscola(); assert.ok(j.noCM());
  j.p.mil.cm.conduta = 5; j.anoColegio(); assert.ok(!j.noCM()); assert.equal(j.p.sch, 'pública');
  assert.ok(j.p.mil.prep.mat > 0, 'o preparo continua');
});

test('eventos do colégio e da academia têm efeitos conhecidos e textos completos', () => {
  const j = jogo(); const ok = new Set(['con', 'tudo', 'cond', 'grad', 'pais', 'fel', 'sau', 'int', 'apa', ...Object.keys(j.MAT_MIL)]), ac = new Set(['classe', 'merito', 'disciplina', 'fel', 'sau', 'int']);
  assert.ok(j.EVENTOS_CM.length >= 12); assert.equal(new Set(j.EVENTOS_CM.map(e => e.id)).size, j.EVENTOS_CM.length);
  for (const e of j.EVENTOS_CM) for (const c of e.c) { for (const o of [c[1], c[4]].filter(Boolean)) for (const k of Object.keys(o)) assert.ok(ok.has(k), e.id + ' ' + k); assert.ok(c[2]); if (c[3] != null) assert.ok(c[5], e.id) }
  for (const e of j.EVENTOS_ACAD) for (const c of e.c) for (const k of Object.keys(c[1])) assert.ok(ac.has(k), k);
  j.matricularCM('pm', 'CPM', false); fechar(j);
  for (let i = 0; i < 30; i++) { j.p.mil.ev = {}; j.eventoCM(); assert.ok(!/undefined/.test(j.Q[0].x)); fechar(j); }
});

test('concurso: quem não estudou não passa; preparado passa; TAF e ficha suja barram', () => {
  const conta = prep => { let n = 0; for (let seed = 1; seed <= 30; seed++) { const j = jogo({ age: 18, ed: 2, sch: null, nivel: '', seed, int: prep ? 95 : 55 }); if (prep) encher(j.p, 90); j.p.condicionamento = 90; if (prep) j.resultadoProva('ita', 5); else { j.iniciarProva('ita'); assert.equal(j.responder(false), 5); } if (/Aprovad/.test(j.Q[0].t)) n++; } return n; };
  assert.equal(conta(0), 0); assert.ok(conta(1) > 22);
  const t = jogo({ age: 18, ed: 2, sch: null, nivel: '', int: 95 }); encher(t.p); t.p.condicionamento = 20; t.resultadoProva('afa', 5); assert.match(t.Q[0].x, /teste físico/);
  const c = jogo({ age: 19, ed: 2, sch: null, nivel: '', int: 95 }); encher(c.p); c.p.condicionamento = 90; c.p.crime.prisoes = 1; c.resultadoProva('espcex', 5); assert.match(c.Q[0].x, /investigação social/);
  const n = jogo({ age: 19, ed: 2, sch: null, nivel: '' }); n.p.nanismo = true;
  assert.match(n.bloqueioProva('afa'), /altura/); assert.equal(n.bloqueioProva('ita'), '');
  assert.match(jogo({ age: 30, ed: 2, sch: null, nivel: '' }).bloqueioProva('afa'), /máxima/);
  assert.equal(jogo().bloqueioProva('epcar'), ''); assert.match(jogo({ nivel: 'fund', serie: 8, age: 13 }).bloqueioProva('epcar'), /9º ano/);
  const u = jogo({ age: 18, ed: 2, sch: null, nivel: '' }); u.iniciarProva('eam'); u.responder(false); fechar(u); assert.match(u.bloqueioProva('eam'), /Feito este ano/);
});

test('academias: do ingresso à formatura, com título de aluno e posto certo no fim', () => {
  for (const [k, titulo, fim] of [['afa', /Cadete da AFA/, /Aspirante/], ['espcex', /Aluna da EsPCEx/, /Aspirante/], ['en', /Aspirante da Escola Naval/, /Guarda-marinha/], ['essa', /Aluna da EsSA/, /3º Sargento/], ['eear', /Aluna da EEAR/, /3º Sargento/], ['eam', /Aprendiz-marinheira/, /Marinheira/]]) {
    const j = jogo({ age: 18, ed: 2, sch: null, nivel: '', int: 95 }); encher(j.p); j.p.condicionamento = 90;
    const e = j.PROVAS_MIL[k]; j.entrarConcurso(k, { nota: 95 });
    assert.match(j.nomePosto(), titulo); assert.match(j.exigenciaPromocao(), /formação/); assert.match(j.p.job.n, titulo);
    assert.match(j.renderFarda(), /Ano de formação/); assert.equal(j.executarAcao('farda:missao'), false);
    for (let i = 0; i < e.anos; i++) { assert.ok(j.p.farda.academia, k + ' ' + i); j.p.age++; j.p.farda.alistado = true; j.anoFarda(); fechar(j); }
    assert.equal(j.p.farda.academia, null); assert.match(j.nomePosto(), fim, k);
    if (e.trilha === 'oficial') assert.equal(j.p.ed, 3);
    j.p.farda.anosPosto = 5; j.p.farda.merito = 100; assert.ok(!/formação:/.test(j.exigenciaPromocao()));
    assert.ok(j.nivelFarda());
  }
  assert.equal(jogo({ age: 18, ed: 2 }).PROVAS_MIL.espcex.aluno[1], 'Cadete da AMAN');
  // duas reprovações desligam
  const r = jogo({ age: 18, ed: 2, sch: null, nivel: '', int: 0 }); r.entrarConcurso('afa', { nota: 40 }); r.p.farda.academia.classe = 0; r.p.farda.alistado = true;
  for (let i = 0; i < 4 && r.naFarda(); i++) { r.p.farda.academia.classe = 0; r.p.age++; r.anoFarda(); fechar(r); }
  assert.ok(!r.naFarda()); assert.equal(r.p.job, null);
});

test('EPCAR leva à AFA e o ITA abre a escolha entre empresa e farda', () => {
  const j = jogo({ int: 90 }); encher(j.p, 80); j.p.condicionamento = 90;
  j.entrarConcurso('epcar'); assert.ok(j.noCM()); assert.match(j.p.mil.cm.n, /Preparatória/);
  j.p.escola.serie = 4; j.p.escola.mediaMedio = 8; j.p.age = 18; j.concluirMedio();
  assert.ok(!j.noCM()); j.clicar(/Seguir para a AFA/); assert.match(j.nomePosto(), /Cadete da AFA/);
  for (const [k, re] of [['ita', /FAB/], ['ime', /Exército/]]) {
    const i = jogo({ age: 18, ed: 2, sch: null, nivel: '' }); i.entrarConcurso(k); assert.equal(i.p.fac.inst, i.PROVAS_MIL[k].n);
    assert.match(JSON.stringify(i.estudosFacts()), /Instituto/); i.p.fac.cr = 8; i.formarFaculdade(); i.clicar(/Só pegar/);
    i.clicar(re); assert.equal(i.p.farda.posto, 3); assert.equal(i.p.cur, 'Engenharia'); assert.ok(!i.FUNCOES_INV.caca.ok());
  }
  const h = jogo({ age: 18, ed: 2, sch: null, nivel: '' }); h.entrarConcurso('ita'); h.p.fac.cr = 8; h.formarFaculdade(); h.clicar(/Só pegar/); h.clicar(/empresa/); assert.equal(h.p.job.sal, 21000);
});

test('alistamento não tira ninguém do colégio militar nem do ITA', () => {
  const j = jogo({ age: 18, g: 'M', serie: 3 }); j.matricularCM('part', 'Prep', false); fechar(j); j.alistamento(); assert.equal(j.Q.length, 0); assert.ok(j.p.farda.alistado);
  const i = jogo({ age: 18, g: 'M', ed: 2, sch: null, nivel: '' }); i.alistamento(); i.p.fac = { inst: 'ITA', c: 'Engenharia' }; i.clicar(/Querer servir/); assert.ok(!i.naFarda());
});

test('vida inteira: ano a ano no colégio militar até um concurso, sem travar', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const j = jogo({ age: 11, nivel: 'fund', serie: 6, ed: 0, seed, int: 75, g: seed % 2 ? 'F' : 'M' });
    j.matricularCM('cm', 'Colégio Militar do Recife', false);
    for (let i = 0; i < 14 && j.p.vivo; i++) { j.ageUp(); fechar(j, 80); assert.equal(j.Q.length, 0, 'fila presa aos ' + j.p.age); }
    assert.ok(!j.p.vivo || j.p.sch !== 'militar' || j.noCM());
    if (j.p.vivo) assert.ok(typeof j.renderFarda() === 'string');
  }
});
