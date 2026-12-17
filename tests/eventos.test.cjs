const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 7, g = 'F', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,REALITIES,CENAS_REALITY,CENAS_REALITY_NOVAS,COOLDOWN_REALITY,motivoReality,
      EVENTOS_TRABALHO,EVENTOS_CRIME,EVENTOS_POL,EVENTOS_FARDA,CORPORACOES,CARGOS_CRIME,CARGOS_POL,NOMEADOS,PATAMARES_FARDA,nivelFarda,
      novoCrime,novaPolitica,novaFarda,trabalhoComum,iniciarReality,etapaReality,eventoCrime,eventoPolitico,eventoFarda,generoTexto};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 5000000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return { ...api, mc: () => elements.get('mc')?.children || [] };
}

const cargosCrime = [0, 1, 2, 3, 4, 5, 6, 7];
const cargosPol = ['vereador', 'depest', 'prefeito', 'depfed', 'governador', 'senador', 'presidente', 'secretario', 'ministro', 'assessor'];

test('os quatro realities têm os nomes dos programas de verdade', () => {
  const j = jogo();
  assert.deepEqual(
    ['confinamento', 'cozinha', 'talentos', 'ilha'].map(id => j.REALITIES[id].n),
    ['BBB', 'MasterChef', 'The Voice', 'Largados e Pelados']
  );
});

test('reality: sem limite por vida, só um intervalo de 4 anos entre participações no mesmo programa', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  const y = j.year();
  p.social = p.social || {};
  p.social.realities = p.social.realities || [];
  p.social.inscricoes = p.social.inscricoes || {};
  assert.equal(j.COOLDOWN_REALITY, 4);
  assert.equal(j.motivoReality('confinamento'), '');
  // Participou ontem: ainda no cooldown.
  p.social.realities.push({ ano: y - 1, id: 'confinamento', programa: 'BBB', resultado: 'x' });
  assert.match(j.motivoReality('confinamento'), /pode voltar em/);
  // Outros programas continuam livres, mesmo com vários realities no histórico: nada de limite de 3.
  for (const [id, n] of [['cozinha', 'MasterChef'], ['talentos', 'The Voice'], ['ilha', 'Largados e Pelados']]) {
    p.social.realities.push({ ano: y - 10, id, programa: n, resultado: 'x' });
  }
  for (let i = 0; i < 5; i++) p.social.realities.push({ ano: y - 20 - i, id: 'cozinha', programa: 'MasterChef', resultado: 'x' });
  assert.equal(j.motivoReality('cozinha'), '', 'passou o cooldown, pode voltar mesmo com 6 participações');
  assert.equal(j.motivoReality('talentos'), '');
  // Exatamente 4 anos depois, libera.
  p.social.realities.length = 0;
  p.social.realities.push({ ano: y - 3, id: 'ilha', programa: 'Largados e Pelados', resultado: 'x' });
  assert.match(j.motivoReality('ilha'), /pode voltar em/);
  p.social.realities[0].ano = y - 4;
  assert.equal(j.motivoReality('ilha'), '');
});

test('reality: participações salvas com o nome antigo do programa contam para o cooldown', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  const y = j.year();
  p.social = p.social || {};
  p.social.inscricoes = p.social.inscricoes || {};
  p.social.realities = [{ ano: y - 1, programa: 'Casa Brasil', resultado: 'x' }];
  assert.match(j.motivoReality('confinamento'), /pode voltar em/);
  p.social.realities = [{ ano: y - 2, programa: 'Canta, Brasil!', resultado: 'x' }];
  assert.match(j.motivoReality('talentos'), /pode voltar em/);
});

test('cada reality tem pelo menos 12 cenas novas e todas rodam sem erro', () => {
  const j = jogo({ age: 25 });
  for (const id of ['confinamento', 'cozinha', 'talentos', 'ilha']) {
    const novas = j.CENAS_REALITY_NOVAS[id];
    assert.ok(novas.length >= 12, id + ' tem poucas cenas novas: ' + novas.length);
    assert.ok(j.CENAS_REALITY[id].length >= novas.length + 3, id + ' mantém as cenas antigas');
    const textos = new Set();
    for (const cena of novas) {
      assert.ok(!textos.has(cena.t), 'cena repetida: ' + cena.t); textos.add(cena.t);
      assert.ok(cena.c.length >= 2, cena.t + ' precisa de escolhas');
      for (const [rot, fn] of cena.c) {
        j.iniciarReality(id);
        j.Q.length = 0;
        const r = fn();
        assert.equal(typeof r, 'string', `${id} · ${cena.t} · ${rot} deve devolver texto`);
        j.personagem().reality = null;
      }
    }
  }
});

test('20 eventos de emprego corporativo, todos válidos', () => {
  const j = jogo();
  assert.ok(j.EVENTOS_TRABALHO.length >= 20);
  const ids = new Set();
  for (const e of j.EVENTOS_TRABALHO) { assert.ok(!ids.has(e.id)); ids.add(e.id); assert.ok(e.c.length >= 2, e.id); }
});

test('cada cargo do crime tem pelo menos 20 eventos', () => {
  const j = jogo();
  const ids = new Set();
  for (const e of j.EVENTOS_CRIME) { assert.ok(!ids.has(e.id), 'id repetido ' + e.id); ids.add(e.id); }
  assert.equal(j.CARGOS_CRIME.length, cargosCrime.length);
  for (const cargo of cargosCrime) {
    const n = j.EVENTOS_CRIME.filter(e => e.ok({ cargo })).length;
    assert.ok(n >= 20, `cargo ${cargo} do crime tem só ${n} eventos`);
  }
});

test('cada cargo político tem pelo menos 20 eventos', () => {
  const j = jogo();
  const ids = new Set();
  for (const e of j.EVENTOS_POL) { assert.ok(!ids.has(e.id), 'id repetido ' + e.id); ids.add(e.id); }
  for (const k of cargosPol) {
    assert.ok(j.CARGOS_POL[k] || j.NOMEADOS[k], k);
    const n = j.EVENTOS_POL.filter(e => e.c && e.c.includes(k)).length;
    assert.ok(n >= 20, `${k} tem só ${n} eventos`);
  }
});

test('os postos de todas as corporações caem em um dos 9 patamares, e cada patamar tem pelo menos 20 eventos', () => {
  const j = jogo();
  const ids = new Set();
  for (const e of j.EVENTOS_FARDA) { assert.ok(!ids.has(e.id), 'id repetido ' + e.id); ids.add(e.id); }
  const vistos = new Set();
  const p = j.personagem();
  for (const [ck, c] of Object.entries(j.CORPORACOES)) {
    for (const [tk, t] of Object.entries(c.trilhas)) {
      for (let i = 0; i < t.postos.length; i++) {
        p.farda = { ...j.novaFarda(), corp: ck, trilha: tk, posto: i };
        const nv = j.nivelFarda();
        assert.ok(j.PATAMARES_FARDA.includes(nv), `${ck}/${tk}/${t.postos[i]} sem patamar`);
        vistos.add(nv);
        const n = j.EVENTOS_FARDA.filter(e => e.ok()).length;
        assert.ok(n >= 20, `${ck}/${t.postos[i]} tem só ${n} eventos possíveis`);
      }
    }
  }
  assert.equal(vistos.size, 9, 'todos os patamares aparecem em alguma carreira');
  for (const nv of j.PATAMARES_FARDA) {
    const n = j.EVENTOS_FARDA.filter(e => e.id.startsWith('z' + nv)).length;
    assert.ok(n >= 20, `patamar ${nv} tem só ${n} eventos`);
  }
});

function rodarOpcoes(j, lista, preparar, filtro) {
  const p = j.personagem();
  let rodadas = 0;
  for (const e of lista.filter(filtro)) {
    const opcoes = e.ch || e.c;
    assert.ok(opcoes.length >= 2, e.id + ' precisa de pelo menos duas escolhas');
    for (let i = 0; i < opcoes.length; i++) {
      for (let tentativa = 0; tentativa < 6; tentativa++) {
        preparar(e);
        j.Q.length = 0;
        let r;
        assert.doesNotThrow(() => { r = opcoes[i][1](); }, `${e.id} · ${opcoes[i][0]}`);
        if (r) assert.ok(typeof r === 'string' || (Array.isArray(r) && typeof r[0] === 'string'), `${e.id} devolveu algo estranho`);
        const txt = Array.isArray(r) ? r[0] : r;
        assert.ok(!/@/.test(txt || ''), `${e.id}: sobrou @ no resultado: ${txt}`);
        rodadas++;
        p.vivo = true;
      }
    }
  }
  return rodadas;
}

test('todas as escolhas dos eventos de crime rodam sem erro', () => {
  const j = jogo({ age: 28 });
  const p = j.personagem();
  const n = rodarOpcoes(j, j.EVENTOS_CRIME.filter(e => e.id.startsWith('x')), () => {
    p.crime = j.novoCrime(); Object.assign(p.crime, { faccao: 'pcc', cargo: 3, respeito: 50, lealdade: 60, calor: 30, apoio: 40 });
    p.s.sau = 100; p.vivo = true; p.m = 500000; delete p.prisao;
  }, () => true);
  assert.ok(n > 400);
});

test('todas as escolhas dos eventos políticos rodam sem erro', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  const n = rodarOpcoes(j, j.EVENTOS_POL.filter(e => e.id.startsWith('y')), () => {
    p.pol = j.novaPolitica();
    p.s.sau = 100; p.vivo = true; p.m = 500000;
  }, () => true);
  assert.ok(n > 400);
});

test('todas as escolhas dos eventos militares rodam sem erro', () => {
  const j = jogo({ age: 35 });
  const p = j.personagem();
  const n = rodarOpcoes(j, j.EVENTOS_FARDA.filter(e => e.id.startsWith('z')), () => {
    p.farda = { ...j.novaFarda(), corp: 'pm', trilha: 'praca', posto: 2 };
    p.s.sau = 100; p.vivo = true; p.m = 500000;
  }, () => true);
  assert.ok(n > 400);
});

test('todas as escolhas dos eventos de emprego rodam sem erro', () => {
  const j = jogo({ age: 35 });
  const p = j.personagem();
  const n = rodarOpcoes(j, j.EVENTOS_TRABALHO, () => {
    p.job = { n: 'Analista', sal: 6000, conc: 0, nivel: 2 };
    p.s.sau = 100; p.vivo = true; p.m = 500000; p.desempenho = 50;
  }, () => true);
  assert.ok(n > 100);
});

test('"@" nos textos vira o ou a conforme o gênero', () => {
  const f = jogo({ g: 'F' }), m = jogo({ g: 'M' });
  assert.match(f.generoTexto('Você foi escolhid@.'), /escolhida\./);
  assert.match(m.generoTexto('Você foi escolhid@.'), /escolhido\./);
});
