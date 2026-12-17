const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 25, g = 'F', m = 0, seed = 12345 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,acoesPessoa,executarRelacao,RELS,renderIntimo,executarIntimo,anoIntimo,
      diagnosticar,processoAgressao,anoJustica,precoMulta,alvoCombate,prepararNPC,person,proximoDia,consumar,LUGARES_INTIMOS,executarAcao,PATLUXO,anoLuxo,patrimonio,temCasaPropria,custoVida:typeof previsao==='function'?previsao:null,mensagemPicante,anoPolitica,requisitoCargo,filiar,executarPolitica,investigacaoJornal,operacaoPF,renderPolitica,recolherPrisao,CARGOS_POL,year,entrarCrime,executarCrime,anoCrime,renderCrime,flagrante,mudarEstado,faccaoPresente,naCrime,rendaCrime,bloqueioEntrarCrime,subirCargo,nomeCargoCrime,ACTS,bloqueioMudanca};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const npc = (a, gen = 'M', extra = {}) => Object.assign(api.prepararNPC({ ...api.person(gen, a, 1, 'Parda'), rel: 70 }, 'Amizade'), { confianca: 60, romance: 60 }, extra);
  return { ...api, mc, clicar, npc, texto: () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent };
}

const fecharTudo = j => { let g = 0; while (j.Q.length && g++ < 20) { const b = j.mc().find(b => !b.disabled && !/nova vida/i.test(b.textContent)); if (!b) break; b.onclick(); } };

test('crime só para adultos, e cada região tem as suas facções', () => {
  const menor = jogo({ age: 17 });
  assert.match(menor.bloqueioEntrarCrime(), /18 anos/);
  assert.equal(menor.executarCrime('crime:entrar'), false);
  const j = jogo({ age: 20 }); // Pernambuco, Nordeste
  assert.equal(j.bloqueioEntrarCrime(), '');
  assert.ok(j.faccaoPresente('fm') && j.faccaoPresente('cdm'));
  assert.ok(!j.faccaoPresente('mil'), 'milícia só no Rio');
  assert.ok(j.faccaoPresente('mil', 'SE', 'Rio de Janeiro'));
  assert.ok(j.faccaoPresente('bdn', 'N', 'Amazonas') && !j.faccaoPresente('bf', 'N', 'Amazonas'));
});

test('entrar pela tela, ganhar a renda do ano e esquentar a polícia', () => {
  const j = jogo({ age: 20 });
  const p = j.personagem();
  assert.equal(j.executarCrime('crime:entrar'), true);
  j.clicar(/Facção Mandacaru/);
  assert.equal(p.crime.faccao, 'fm');
  assert.equal(j.nomeCargoCrime(), 'Olheira');
  p.crime.calor = 40; p.crime.apoio = 0; p.crime.respeito = 0;
  const antes = p.caixaCent;
  j.anoCrime(); fecharTudo(j);
  assert.ok(p.caixaCent > antes || !p.vivo || p.prisao.restantes > 0, 'renda do crime');
  assert.match(j.renderCrime(), /Calor da polícia/);
});

test('subir de cargo e o batismo da Família', () => {
  const j = jogo({ age: 25, g: 'M' });
  const p = j.personagem();
  j.entrarCrime('fb');
  j.subirCargo(); j.clicar(/Aceitar a subida/);
  assert.equal(j.nomeCargoCrime(), 'Avião');
  p.crime.cargo = 3;
  j.subirCargo();
  assert.match(j.texto(), /Batismo/);
  j.clicar(/Aceitar o batismo/);
  assert.equal(p.crime.batizado, true);
  j.subirCargo(); j.clicar(/Aceitar a subida/);
  assert.equal(j.nomeCargoCrime(), 'Gerente da boca');
  p.crime.cargo = 6;
  assert.equal(j.nomeCargoCrime(), 'Sintonia da quebrada');
});

test('flagrante: calado vai preso, delação vira jurado de morte', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  j.entrarCrime('cdm'); p.crime.cargo = 4;
  j.flagrante(); j.clicar(/não falar nada/);
  assert.ok(p.prisao.restantes >= 8);
  assert.equal(p.crime.prisoes, 1);
  assert.ok(j.naCrime(), 'continua na facção dentro da cadeia');
  const k = jogo({ age: 30 });
  const q = k.personagem();
  k.entrarCrime('cdm'); q.crime.cargo = 2;
  k.flagrante(); k.clicar(/delação/);
  assert.equal(q.crime.jurado, 'cdm');
  assert.ok(!k.naCrime());
  assert.equal(k.entrarCrime('cdm')[1], 'bad');
  assert.ok(!k.naCrime(), 'quem delatou não volta');
});

test('na cadeia, quem não é de facção pode fechar com a do pavilhão', () => {
  const j = jogo({ age: 22 });
  const p = j.personagem();
  j.recolherPrisao(3, 'Agressão');
  const item = j.ACTS().find(x => x.k === 'prisao:fechar');
  assert.ok(item, 'opção de fechar com a facção');
  item.fn();
  assert.ok(j.naCrime());
  assert.ok(j.ACTS().some(x => x.k === 'prisao:sintonia'));
});

test('dívida grande vira cobrança, e fugir abre a mudança de estado', () => {
  const j = jogo({ age: 28 });
  const p = j.personagem();
  j.entrarCrime('fm'); p.crime.cargo = 3; p.crime.divida = 10000000; p.crime.calor = 0;
  j.Q.length = 0;
  j.anoCrime();
  assert.match(j.texto(), /Cobrança/);
  j.clicar(/Fugir para outro estado/);
  assert.equal(p.crime.jurado, 'fm');
  assert.match(j.texto(), /Para onde fugir/);
  j.clicar(/^Sul/);
  j.clicar(/Rio Grande do Sul/);
  j.clicar(/Na capital/);
  assert.equal(p.uf, 'Rio Grande do Sul');
  assert.equal(p.cid, 'Porto Alegre');
  assert.equal(p.reg, 'S');
});

test('mudar de estado: perde o emprego comum, e a facção sem força fica para trás', () => {
  const j = jogo({ age: 30, m: 20000 });
  const p = j.personagem();
  j.entrarCrime('fm'); p.crime.cargo = 2;
  const r = j.mudarEstado('S', 2, false);
  assert.equal(p.uf, 'Paraná');
  assert.equal(p.cid, 'interior de Paraná');
  assert.ok(!j.naCrime(), 'a Mandacaru não tem força no Sul');
  assert.match(r[0], /sem contato com a FM/);
  const k = jogo({ age: 30, m: 20000 });
  k.personagem().pol.cargo = { k: 'vereador', inicio: 2055, fim: 2058 };
  assert.match(k.bloqueioMudanca(), /mandato/);
});

test('sair pela igreja tira do crime sem virar jurado', () => {
  const j = jogo({ age: 26 });
  const p = j.personagem();
  j.entrarCrime('cdm');
  assert.equal(j.executarCrime('crime:sair'), true);
  j.clicar(/igreja/);
  assert.ok(!j.naCrime());
  assert.equal(p.crime.jurado, null);
  assert.match(j.bloqueioEntrarCrime(), /igreja/);
});
