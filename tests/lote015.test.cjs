const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 11, g = 'F', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,C,sortearNascimento,PARTIDOS,explicarMorte,die,vagas,listarVagas,vagasCatalogo,categoriaVaga,CAT_VAGA,JOBS,
      anoIdentidade,generoInteresse,pessoaCasual,assumirOrientacao,iniciarAssuncaoTrans,executarIdentidade,bloqueioIdentidade,renderIdentidade,orientacaoTexto,identidadeTexto,
      contratarAcompanhante,menuAcompanhante,aplicarProc,PROC_TRANS,avatar,ICO_ACAO,REG,CLS,preview,executarIntimo,fertil,euGestante,podeTerFilhoBio,mulherDoEncontro,infoContracepcao,gravidez,acoesPessoa,riscosEncontro,ask:ask};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 5000000, pais: [{ n: 'Mae Souza', a: 60, g: 'F', cor: 'Parda', rel: 70, vivo: true, papel: 'Mãe' }], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return api;
}

test('estado e classe de nascimento são sorteados e a tela inicial não deixa escolher', () => {
  assert.doesNotMatch(html, /id="quf"|id="qcls"/);
  const j = jogo();
  const regs = new Set(), cls = new Set();
  for (let i = 0; i < 300; i++) { j.sortearNascimento(); regs.add(j.C.reg); cls.add(j.C.cls); assert.ok(j.REG[j.C.reg].uf[j.C.uf]); }
  assert.equal(regs.size, 5, 'todas as regiões podem sair');
  assert.equal(cls.size, 4, 'todas as classes podem sair');
});

test('partidos famosos: PSOL, PT, PDT e PL do mais à esquerda ao mais à direita', () => {
  const j = jogo();
  for (const k of ['psol', 'pt', 'pdt', 'pl']) assert.ok(j.PARTIDOS[k], k);
  assert.equal(j.PARTIDOS.psol.espectro, 'Esquerda radical');
  assert.equal(j.PARTIDOS.pl.espectro, 'Direita radical');
  assert.equal(j.PARTIDOS.psol.ideo, 'esquerda');
  assert.equal(j.PARTIDOS.pl.ideo, 'direita');
});

test('carro, moto e casa têm emojis diferentes', () => {
  const j = jogo();
  const ico = t => (j.ICO_ACAO.find(e => e[0].test(t)) || [])[1];
  assert.equal(ico('Comprar uma moto'), '🏍️');
  assert.equal(ico('Alugar um carro'), '🚗');
  assert.equal(ico('Alugar um apartamento'), '🏢');
  assert.equal(ico('Comprar casa própria'), '🏡');
  assert.notEqual(ico('Financiar o carro'), '🏠');
});

test('a morte explica a causa e o porquê', () => {
  const j = jogo({ age: 62 });
  const p = j.personagem();
  p.doencas = [{ id: 'diabetes2', anos: 5, diag: true, tratada: false }];
  const casos = ['problemas de saúde', 'causas naturais', 'um acidente de trânsito', 'complicações do diabetes tipo 2 sem tratamento', 'complicações após um confronto', 'ferimentos em serviço, num tiroteio'];
  for (const c of casos) {
    const m = j.explicarMorte(c);
    assert.ok(m.porque.length > 60, c + ' → ' + m.porque);
    assert.match(m.causa, /./);
  }
  j.die('problemas de saúde');
  assert.equal(p.vivo, false);
  assert.ok(p.morte.porque.length > 40);
  assert.match(p.log.at(-1).l.at(-1)[0], /faleceu aos 62 anos/);
});

test('filtro de vagas: cada profissão tem uma área e há pelo menos 150 vagas', () => {
  const j = jogo({ age: 25, extra: { habilidades: { atendimento: 50, tecnica: 50, software: 50 } } });
  assert.ok(j.JOBS.length >= 150, 'só ' + j.JOBS.length);
  for (const v of j.vagasCatalogo()) assert.ok(j.CAT_VAGA[j.categoriaVaga(v)], v.n + ' sem área válida');
  const novas = j.JOBS.filter(x => x.cat);
  assert.ok(novas.length >= 80, 'empregos novos: ' + novas.length);
  j.Q.length = 0;
  j.vagas();
  assert.equal(j.Q[0].t, 'Vagas abertas');
  const rotulos = j.Q[0].ch.map(c => c[0]);
  assert.ok(rotulos.some(r => /Tecnologia/.test(r)) && rotulos.some(r => /Saúde/.test(r)));
  assert.ok(rotulos.length >= 10);
  j.Q.length = 0;
  j.listarVagas('obra', true);
  assert.match(j.Q[0].t, /Construção e ofícios/);
  assert.ok(j.Q[0].ch.length > 5);
});

test('orientação: todo mundo nasce hétero, quem descobre pode assumir ou reprimir, e os encontros respeitam isso', () => {
  const j = jogo({ age: 20, g: 'F' });
  const p = j.personagem();
  assert.equal(p.sexual.orient, 'hetero');
  assert.equal(j.generoInteresse(), 'M');
  p.sexual.orient = 'gay';
  assert.equal(j.generoInteresse(), 'F');
  for (let i = 0; i < 20; i++) assert.equal(j.pessoaCasual('teste').g, 'F');
  assert.equal(j.orientacaoTexto(), 'Lésbica');
  p.sexual.reprimida = true;
  assert.equal(j.generoInteresse(), 'M', 'quem reprime vive como hétero');
  const fel = p.s.fel;
  j.anoIdentidade();
  assert.ok(p.s.fel < fel, 'reprimir cobra tristeza');
  j.assumirOrientacao();
  assert.equal(p.sexual.reprimida, false);
  assert.equal(p.sexual.assumida, true);
  p.sexual.orient = 'bi';
  const gs = new Set(); for (let i = 0; i < 60; i++) gs.add(j.generoInteresse());
  assert.equal(gs.size, 2);
});

test('a descoberta de orientação e de identidade acontece sozinha com o tempo, em poucas vidas', () => {
  let orient = 0, trans = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const j = jogo({ age: 12, seed });
    const p = j.personagem();
    for (let a = 12; a <= 40; a++) { p.age = a; j.Q.length = 0; j.anoIdentidade(); j.Q.length = 0; }
    if (p.sexual.descoberta) orient++;
    if (p.trans.descoberta) trans++;
  }
  assert.ok(orient > 10 && orient < 100, 'orientação: ' + orient + ' de 300');
  assert.ok(trans < 20, 'identidade: ' + trans + ' de 300');
});

test('transição de gênero: nome social, acompanhamento, hormônio, retificação e cirurgia', () => {
  const j = jogo({ age: 22, g: 'M' });
  const p = j.personagem();
  p.trans.id = true; p.trans.sexoBio = 'M'; p.trans.descoberta = 2020;
  const nomeAntes = p.nome;
  j.iniciarAssuncaoTrans();
  assert.equal(p.g, 'F');
  assert.equal(p.trans.assumida, true);
  assert.notEqual(p.nome, nomeAntes);
  assert.equal(p.trans.nomeCivil, nomeAntes);
  assert.equal(j.identidadeTexto(), 'Mulher trans');
  assert.equal(j.fertil({ g: 'M', a: 30 }), 0, 'mulher trans não engravida');
  assert.match(j.bloqueioIdentidade('idn:horm'), /acompanhamento/);
  p.trans.acomp = j.year() - 2;
  assert.equal(j.bloqueioIdentidade('idn:horm'), '');
  assert.equal(j.bloqueioIdentidade('idn:nome'), '');
  j.Q.length = 0;
  assert.equal(j.executarIdentidade('idn:horm'), true);
  assert.equal(j.Q[0].t, 'Hormonioterapia');
  j.Q[0].ch[1][1]();
  assert.equal(p.trans.hormonio, j.year());
  const proc = j.PROC_TRANS.F.find(x => x.k === 'afirmacao');
  const antes = p.m;
  j.aplicarProc(proc, 'particular');
  assert.ok(p.trans.procs.includes('afirmacao'));
  for (let i = 0; i < 20; i++) { j.Q.length = 0; j.anoIdentidade(); }
  assert.ok(j.renderIdentidade().includes('Mulher trans'));
});

test('profissionais do sexo: só adultos, com faixas de preço e risco', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  j.Q.length = 0;
  j.contratarAcompanhante();
  assert.match(j.Q[0].t, /profissional/i);
  j.Q[0].ch[0][1]();
  const faixa = j.Q.at(-1);
  assert.equal(faixa.ch.length, 4);
  const antes = p.m;
  faixa.ch[1][1]();
  assert.ok(p.m < antes, 'pagou pelo serviço');
});

test('a região de nascimento pode ser escolhida, mas estado e classe continuam sorteados', () => {
  assert.match(html, /id="qreg"/);
  const j = jogo();
  const ufs = new Set(), cls = new Set();
  for (let i = 0; i < 200; i++) { j.C.regEsc = 'S'; j.sortearNascimento(); assert.equal(j.C.reg, 'S'); ufs.add(j.C.uf); cls.add(j.C.cls); }
  assert.ok(ufs.size === 3 && cls.size >= 3, 'estado e classe variam: ' + [...ufs] + ' / ' + [...cls]);
  j.C.regEsc = null;
  const regs = new Set(); for (let i = 0; i < 300; i++) { j.sortearNascimento(); regs.add(j.C.reg); }
  assert.equal(regs.size, 5);
});

test('0.41.1 mulher trans nunca engravida: encontro, plano de filho e contracepção', () => {
  const j = jogo({ age: 28, g: 'M' });
  const p = j.personagem();
  p.trans.id = true; p.trans.sexoBio = 'M'; p.trans.descoberta = 2020;
  j.iniciarAssuncaoTrans();
  assert.equal(p.g, 'F');
  assert.equal(j.euGestante(), false);
  const par = { n: 'Caio Souza', g: 'M', a: 30, vivo: true, rel: 90, confianca: 90, id: 77 };
  assert.equal(j.fertil(par), 0);
  assert.equal(j.podeTerFilhoBio(par), false, 'sem plano de filho biológico');
  assert.match(j.infoContracepcao(par), /não existe risco de gravidez/);
  // nem a camisinha estourada gera gravidez
  let gravidas = 0;
  for (let i = 0; i < 200; i++) if (j.riscosEncontro(par, false, true).some(r => r.tipo === 'grav')) gravidas++;
  assert.equal(gravidas, 0);
  // chamar a gravidez direto também não registra nada
  j.gravidez(par);
  assert.equal(p.intimo.gestacoes.length, 0);
  assert.equal(j.mulherDoEncontro(par), null);
});

test('0.41.1 mulher cis e homem trans continuam podendo ter filhos', () => {
  const m = jogo({ age: 28, g: 'F' });
  const par = { n: 'Caio Souza', g: 'M', a: 30, vivo: true, rel: 90, confianca: 90, id: 77 };
  assert.equal(m.euGestante(), true);
  assert.equal(m.podeTerFilhoBio(par), true);
  assert.ok(m.fertil(par) > 0);
  const h = jogo({ age: 28, g: 'F' });
  const p = h.personagem();
  p.trans.id = true; p.trans.sexoBio = 'F'; p.trans.descoberta = 2020;
  h.iniciarAssuncaoTrans();
  assert.equal(p.g, 'M');
  assert.equal(h.euGestante(), false);
  const parceira = { n: 'Bia Lima', g: 'F', a: 27, vivo: true, rel: 90, confianca: 90, id: 78 };
  assert.equal(h.podeTerFilhoBio(parceira), true, 'a parceira pode gestar');
  assert.ok(h.fertil(parceira) > 0);
});

test('0.41.1 save antigo: mulher trans grávida perde a gravidez e o plano indevidos', () => {
  const j = jogo({ age: 30, g: 'M' });
  const p = j.personagem();
  p.trans.id = true; p.trans.sexoBio = 'M'; p.trans.descoberta = 2020;
  j.iniciarAssuncaoTrans();
  p.intimo.gestacoes.push({ ano: j.year() + 1, parId: 1, parNome: 'Caio' });
  p.planoFamilia = { tipo: 'Nascimento', ano: j.year() + 1, parId: 1 };
  p.trans.sexoBio = null; // saves antigos podiam não ter o campo
  j.carregar(JSON.parse(JSON.stringify(p)));
  const q = j.personagem();
  assert.equal(q.trans.sexoBio, 'M');
  assert.equal(q.intimo.gestacoes.length, 0);
  assert.equal(q.planoFamilia, null);
});
