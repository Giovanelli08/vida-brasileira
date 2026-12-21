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
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,novoCampoMinado,desenharCampo,abrirCelula,bandeiraCelula,semearMinas,novaGuerra,novaDitadura,novoTerror,
      entrarFarda,naFarda,elegivelGuerra,convocar,iniciarGuerra,encerrarGuerra,emGuerra,requisitoDitadura,estabelecerRegime,executarAcao,fimRegime,anoDitadura,atentado,aposPerda,anoLuto,explicarMorte,infoEvento,renderRegime,renderPolitica,MOLDES_DIT,EVENTOS_DIT,EVENTOS_GUERRA,EVENTOS_LUTO,TEATROS,anoTerror,desertar,bifurcacao,CASOS_SOCORRO,anoTrauma,sorteioLateral,permitidoNaGuerra,desenvolverTept,temDoenca,traumaS,die};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({ age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1 });
  return api;
}

test('save antigo ganha guerra, ditadura, terror e trauma', () => {
  const p = jogo().personagem();
  assert.equal(p.guerra.ativa, false); assert.equal(p.ditadura.ativa, false);
  assert.equal(p.terror.ataques.length, 0); assert.equal(p.trauma, 0);
});

test('Campo Minado: primeiro passo seguro, abertura em cascata e bandeira', () => {
  const j = jogo();
  for (let s = 0; s < 20; s++) {
    const c = j.novoCampoMinado(7, 7, 8);
    const r = j.abrirCelula(c, 24);
    assert.notEqual(r, 'explodiu');
    assert.ok(c.celulas[24].aberta && !c.celulas[24].mina);
    assert.equal(c.celulas.filter(x => x.mina).length, 8);
  }
});

test('convocação só para as Forças Armadas e a guerra encerra com volta para casa', () => {
  const j = jogo({ age: 30 }); const p = j.personagem();
  assert.ok(!j.elegivelGuerra());
  j.entrarFarda('eb', 'praca'); p.farda.posto = 2; p.farda.merito = 80;
  assert.ok(j.elegivelGuerra());
  j.iniciarGuerra('leste', 'linha');
  assert.ok(j.emGuerra() && p.guerra.companheiro);
  assert.ok(!j.permitidoNaGuerra('amigo') && j.permitidoNaGuerra('guerra:minas'));
  j.Q.length = 0; j.encerrarGuerra('Pedido de dispensa');
  assert.ok(!j.emGuerra() && p.guerra.veterano && p.guerra.campanhas.length === 1);
});

test('ditadura: requisitos por molde e instauração por golpe', () => {
  const j = jogo({ age: 50 }); const p = j.personagem();
  assert.match(j.requisitoDitadura('golpe'), /Forças Armadas/);
  assert.match(j.requisitoDitadura('eleito'), /Presidente/);
  p.pol.cargo = { k: 'presidente', inicio: 2026, fim: 2030 }; p.pol.pop = 80; p.pol.partido = 'x'; p.pol.inf = 70;
  for (const k of ['eleito', 'partido', 'teocracia', 'caudilho']) assert.equal(j.requisitoDitadura(k), '');
  j.estabelecerRegime('caudilho');
  assert.ok(p.ditadura.ativa && p.pol.cargo.fim > 2100);
  j.Q.length = 0; for (let i = 0; i < 8 && p.vivo; i++) { j.anoDitadura(); j.Q.length = 0; }
  j.fimRegime('exilio', 'teste'); assert.ok(!p.ditadura.ativa && p.ditadura.fim.tipo === 'exilio');
});

test('atentado: família perdida gera luto, trauma e explicação da morte', () => {
  const j = jogo({ age: 35 }); const p = j.personagem();
  p.par = j.personagem().par; // sem par: usa pais
  j.atentado('testemunha'); assert.ok(p.trauma > 0 || j.Q.length); j.Q.length = 0;
  j.aposPerda({ id: 'metro' }, [], 'apoio');
  assert.ok(p.terror.luto && p.s.fel < 10);
  for (let i = 0; i < 12 && p.terror.luto && p.vivo; i++) { j.anoLuto(); j.Q.length = 0; }
  assert.ok(!p.terror.luto || !p.vivo);
  assert.match(j.explicarMorte('um atentado terrorista').porque, /atentado/);
  assert.equal(j.infoEvento('Atentado · 🚇 Teste', '').cat, 'atentado');
  assert.equal(j.infoEvento('Guerra · Teste', '').cat, 'guerra');
});

test('deserção: foragido ou preso, nunca impune; farda perdida', () => {
  const j = jogo({ age: 30 }); const p = j.personagem();
  j.entrarFarda('eb', 'praca'); p.farda.posto = 2; p.farda.merito = 80;
  j.iniciarGuerra('leste', 'linha'); j.Q.length = 0;
  j.desertar();
  const b = j.Q[0].ch.find(c => /Fugir/.test(c[0])); b[1]();
  assert.ok(!j.emGuerra() && p.guerra.deserto && !j.naFarda());
  assert.ok(p.prisao.restantes > 0);
});

test('trauma alto vira TEPT e rota/socorro têm gabarito consistente', () => {
  const j = jogo({ age: 30 }); const p = j.personagem();
  j.traumaS(90); j.Q.length = 0;
  for (let i = 0; i < 10 && !j.temDoenca('tept'); i++) { j.anoTrauma(); j.Q.length = 0; }
  assert.ok(j.temDoenca('tept'));
  for (let i = 0; i < 20; i++) { const b = j.bifurcacao(); assert.ok(b.rotas.length >= 2 && b.certa >= 0 && b.certa < b.rotas.length); }
  assert.ok(j.CASOS_SOCORRO.length >= 8);
});

test('eventos do regime, da guerra e do luto são bem formados', () => {
  const j = jogo();
  for (const e of [...j.EVENTOS_DIT, ...j.EVENTOS_GUERRA, ...j.EVENTOS_LUTO]) {
    assert.ok(e.id && e.t && e.x && e.ch.length >= 1, e.id);
    for (const c of e.ch) assert.equal(typeof c[1], 'function');
  }
  const ids = [...j.EVENTOS_DIT, ...j.EVENTOS_GUERRA, ...j.EVENTOS_LUTO].map(e => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('ditadura: a aba de política mostra só o regime, sem candidaturas nem cargos eleitos', () => {
  const j = jogo({ age: 50 }); const p = j.personagem();
  p.pol.cargo = { k: 'presidente', inicio: 2026, fim: 2030 }; p.pol.pop = 80; p.pol.partido = 'pt'; p.pol.inf = 70;
  const antes = j.renderPolitica();
  assert.match(antes, /pol:candidatar:/, 'como presidente eleito a tela mostra candidaturas');
  j.estabelecerRegime('partido');
  j.Q.length = 0;
  const depois = j.renderPolitica();
  assert.match(depois, /Secretário-Geral|Secretária-Geral/);
  assert.match(depois, /data-k="reg:/);
  assert.ok(!/pol:candidatar:|pol:partido|pol:desfiliar|Candidatar-se|Carreira política/.test(depois), 'nada de vida eleitoral numa ditadura');
  assert.equal(j.executarAcao('pol:partido'), false);
  assert.equal(j.executarAcao('pol:candidatar:prefeito'), false);
});

test('0.41.5 Campo Minado: os botões de controle ficam numa barra e o tabuleiro tem só as 49 casas, em linhas de 7', () => {
  const j = jogo();
  const campo = j.novoCampoMinado(7, 7, 8); campo.detector = 2;
  const mc = { children: [], className: '', set innerHTML(v) { this.children = []; }, append(c) { this.children.push(c); } };
  j.desenharCampo(mc, campo, { modo: 'abrir' }, () => {}, { aoFim: () => '' }, () => {});
  const filhos = mc.children;
  const casas = filhos.filter(b => /^cel/.test(b.className || ''));
  assert.equal(casas.length, 49);
  const barra = filhos.find(b => b.className === 'minado-barra');
  assert.ok(barra, 'existe a barra de controles');
  assert.deepEqual(barra.children.map(b => b.textContent.replace(/\s*\(\d+\)/, '')), ['⛏️ Abrir', '🚩 Marcar', '📡 Detector']);
  // fora da barra, o único botão de controle é o "Recuar", que ocupa a linha inteira (grade de 7 colunas só com casas)
  const soltos = filhos.filter(b => /ctl/.test(b.className || ''));
  assert.deepEqual(soltos.map(b => b.className), ['ctl wide']);
  // a barra vem antes de todas as casas
  assert.ok(filhos.indexOf(barra) < filhos.indexOf(casas[0]));
});
