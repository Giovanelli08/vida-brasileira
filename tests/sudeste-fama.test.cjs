const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ saved, uf = 'Rio de Janeiro', cid = 'Rio de Janeiro', reg = 'SE', age = 21, m = 0 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    querySelectorAll: () => [], createElement: element
  };
  const localStorage = { getItem: () => saved, setItem: (_, v) => { saved = v; } };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},salvar:()=>save(),boot,Q,ACTS,ageUp,confirmarAno,proximoDia,executarAcao,
      EVENTOS_SUDESTE,elegivelSudeste,escolherSudeste,enfileirarSudeste,culturaDe,pickEvents,openSheet,render,
      totalSeg,nivelFama,ganharSeguidores,postar,gerarPropostas,anoRedes,checarCancelamento,iniciarReality,renderRedes,REALITIES,EVENTOS_FAMA,eventoFama,occ};
  }`);
  const ctx = { document, localStorage, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Silva', g: 'F', cid, uf, reg, cor: 'Parda', cls: 1, seed: 12345,
    s: { fel: 70, sau: 90, int: 60, apa: 60 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  // Responde a fila de janelas sempre na opção de índice i (ou a primeira habilitada).
  const responderTudo = (i = 0, limite = 200) => {
    let n = 0;
    while (api.Q.length && n++ < limite) {
      const bs = mc().filter(b => !b.disabled && !/nova vida/i.test(b.textContent));
      if (!bs.length) { api.Q.length = 0; break; }
      (bs[i] || bs[0]).onclick();
    }
    return n;
  };
  return { ...api, el: id => document.getElementById(id), mc, responderTudo, salvo: () => saved };
}

test('catálogo do Sudeste cobre os quatro estados com três saídas cada', () => {
  const j = jogo();
  const ids = new Set();
  const porUf = {};
  for (const e of j.EVENTOS_SUDESTE) {
    assert.ok(!ids.has(e.id), 'id repetido ' + e.id); ids.add(e.id);
    porUf[e.uf] = (porUf[e.uf] || 0) + 1;
    assert.equal(e.opcoes.map(o => o.tipo).join(), "positivo,negativo,neutro");
    assert.equal(JSON.stringify(e.opcoes[2].efeitos), "{}");
  }
  for (const uf of ['SP', 'RJ', 'MG', 'ES', 'SUD']) assert.ok(porUf[uf] >= 7, uf + ' tem poucos eventos');
  assert.ok(j.EVENTOS_SUDESTE.length >= 45);
});

test('eventos respeitam estado, capital ou interior e região', () => {
  const rio = jogo();
  const ev = id => rio.EVENTOS_SUDESTE.find(e => e.id === id);
  assert.equal(rio.elegivelSudeste(ev('RJ-02')), true);
  assert.equal(rio.elegivelSudeste(ev('SP-01')), false);
  assert.equal(rio.elegivelSudeste(ev('RJ-08')), false, 'evento do interior não aparece na capital');
  const serra = jogo({ cid: 'interior de Rio de Janeiro' });
  assert.equal(serra.elegivelSudeste(serra.EVENTOS_SUDESTE.find(e => e.id === 'RJ-08')), true);
  const bahia = jogo({ reg: 'NE', uf: 'Bahia', cid: 'Salvador' });
  assert.equal(bahia.escolherSudeste(), null, 'Sudeste não aparece para quem é do Nordeste');
});

test('escolha com preço fica desativada sem saldo, e a neutra não muda nada', () => {
  const j = jogo({ m: 0 });
  const p = j.personagem();
  j.enfileirarSudeste(j.EVENTOS_SUDESTE.find(e => e.id === 'RJ-03'));
  const bs = j.mc();
  const comPreco = bs.find(b => /R\$ 25/.test(b.textContent));
  assert.ok(comPreco.disabled);
  const antes = JSON.stringify(p.s);
  bs.find(b => /sombra/.test(b.textContent)).onclick();
  assert.equal(JSON.stringify(p.s), antes);
  assert.equal(p.eventosSudeste['RJ-03'], 2026 + 21);
});

test('cultura por estado aparece nas atividades e no nascimento', () => {
  const j = jogo({ uf: 'Minas Gerais', cid: 'Belo Horizonte' });
  const c = j.culturaDe('SE', 'Minas Gerais');
  assert.equal(c.rotulo, 'Cultura de Minas Gerais');
  assert.ok(c.comida.includes('pão de queijo'));
  const acts = j.ACTS();
  assert.ok(acts.some(a => a.grp === 'Cultura de Minas Gerais' && a.k === 'tipico'));
  assert.equal(j.culturaDe('NE', 'Bahia').rotulo, 'Cultura do Nordeste');
});

test('criar perfis, postar gasta 1 ponto e só um post por dia', () => {
  const j = jogo();
  const p = j.personagem();
  assert.equal(j.executarAcao('soc:criar'), true);
  j.mc()[0].onclick();
  assert.equal(p.social.ativo, true);
  assert.equal(p.social.nicho, 'humor');
  assert.ok(j.totalSeg() > 0);
  assert.equal(j.executarAcao('soc:post:curto'), true);
  j.responderTudo();
  assert.equal(p.social.posts.length, 1);
  assert.equal(p.tempo.gastoAno, 1);
  assert.equal(j.executarAcao('soc:post:foto'), false, 'segundo post no mesmo dia');
  j.proximoDia();
  assert.equal(j.executarAcao('soc:post:foto'), true);
  assert.equal(j.executarAcao('soc:post:live'), false, 'live exige 1 mil seguidores no Tela');
});

test('patrocínio: contrato paga na virada com 3 posts e é rescindido sem eles', () => {
  const j = jogo();
  const p = j.personagem();
  j.executarAcao('soc:criar'); j.mc()[0].onclick();
  p.social.redes = { foto: 40000, curto: 30000, longo: 10000 };
  p.social.propostas = [{ id: 'x1', marca: 'Café Serra Alta', cat: 'Café', risco: 0, tipo: 'contrato', valor: 20000, anos: 2 }];
  assert.equal(j.executarAcao('soc:aceitar:x1'), true);
  assert.equal(p.social.contratos.length, 1);
  for (let d = 0; d < 3; d++) { j.executarAcao('soc:post:foto'); j.responderTudo(); j.proximoDia(); }
  const caixa = p.caixaCent;
  p.age++; j.anoRedes();
  assert.ok(p.caixaCent - caixa >= 20000 * 100, 'recebeu o contrato');
  assert.equal(p.social.contratos[0].anos, 1);
  p.age++; j.anoRedes();
  assert.equal(p.social.contratos.length, 0, 'sem posts, a marca rescinde');
});

test('reputação muito baixa leva a cancelamento e perda de seguidores', () => {
  const j = jogo();
  const p = j.personagem();
  j.executarAcao('soc:criar'); j.mc()[0].onclick();
  p.social.redes = { foto: 100000, curto: 100000, longo: 0 };
  p.social.contratos = [{ marca: 'X', valor: 1, anos: 1, risco: 0 }];
  p.social.reputacao = 10;
  assert.equal(j.checarCancelamento(), true);
  assert.ok(j.totalSeg() < 200000);
  assert.equal(p.social.contratos.length, 0);
  assert.equal(p.social.cancelamentos, 1);
});

test('reality do começo ao fim: bloqueia a virada, retoma após recarregar e termina com histórico', () => {
  const j = jogo();
  const p = j.personagem();
  j.iniciarReality('confinamento');
  assert.ok(p.reality);
  assert.match(j.occ(), /Casa Brasil/);
  j.salvar();
  // Recarrega no meio do programa.
  const r = jogo({ saved: j.salvo() });
  const p2 = r.personagem();
  r.Q.length = 0;
  r.boot();
  assert.ok(r.Q.length >= 1, 'o reality reabre depois de recarregar');
  r.confirmarAno();
  assert.ok(!r.Q.some(q => q.t === 'Avançar um ano'), 'não dá para avançar o ano no meio do reality');
  r.responderTudo();
  assert.equal(r.personagem().reality, null);
  assert.equal(r.personagem().social.realities.length, 1);
  assert.ok(r.totalSeg() > 10000, 'sai do programa com seguidores');
});

test('virada do ano roda redes e eventos sem erro numa vida longa no Sudeste', () => {
  for (const uf of [['São Paulo', 'São Paulo'], ['Rio de Janeiro', 'Rio de Janeiro'], ['Minas Gerais', 'interior de Minas Gerais'], ['Espírito Santo', 'Vitória']]) {
    const j = jogo({ uf: uf[0], cid: uf[1], age: 13 });
    const p = j.personagem();
    j.executarAcao('soc:criar'); j.mc()[0].onclick();
    for (let ano = 0; ano < 40 && p.vivo; ano++) {
      for (let d = 0; d < 4; d++) { j.executarAcao('soc:post:' + ['curto', 'foto', 'longo', 'treta'][d]); j.responderTudo(); j.proximoDia(); }
      for (const pr of [...p.social.propostas]) { j.executarAcao('soc:aceitar:' + pr.id); j.responderTudo(); }
      j.Q.length = 0; j.ageUp(); j.responderTudo();
    }
    assert.ok(Object.keys(p.eventosSudeste).length > 5, uf[0] + ' recebeu eventos do Sudeste');
    assert.ok(p.social.posts.length > 0);
  }
});

test('save antigo ganha perfil social vazio', () => {
  const j = jogo();
  const p = j.personagem();
  assert.equal(p.social.ativo, false);
  assert.equal(JSON.stringify(p.eventosSudeste), "{}");
  assert.match(j.renderRedes(), /Criar perfis nas redes/);
});
