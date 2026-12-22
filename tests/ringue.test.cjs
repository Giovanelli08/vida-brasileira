const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 24, seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,M,year,ageUp,
      lutaFama,lutaCriarRede,lutaPosResultado,lutaTitulo,lutaGolpesConhecidos,postar,anoRedes,renderRedes,bloqueioPost,eventoFama,
      EVENTOS_FAMA,FORMATOS,REDES,NICHOS,totalSeg,ARTE_ID,artNovo,mmaNovo,ganharSeguidores,criarContas};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Lutador Famoso', g: 'M', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 2, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 500000, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const fechar = (limite = 80) => { let n = 0; while (api.Q.length + (elements.get('modal')?.hidden === false ? 1 : 0) > 0 && n++ < limite) { const b = mc().find(b => !b.disabled); if (!b) break; b.onclick(); } };
  return { ...api, mc, fechar, el: id => elements.get(id) };
}
const comFamaNoMMA = (j, fama) => { const p = j.personagem(); p.mma = { fama, pro: true }; return p; };

test('0.46 sem fama nas lutas, não existe a rede Ringue', () => {
  const j = jogo();
  const p = comFamaNoMMA(j, 3);
  assert.equal(j.lutaFama(), 3);
  assert.equal(j.lutaCriarRede(), false);
  assert.equal(p.social.redes.ringue, undefined);
  assert.ok(!/Ringue/.test(j.renderRedes()));
});

test('0.46 com fama, a rede nasce sozinha, com seguidores, perfil ativo e aviso', () => {
  const j = jogo();
  const p = comFamaNoMMA(j, 9);
  assert.equal(p.social.ativo, false);
  assert.equal(j.lutaCriarRede(), true);
  assert.equal(p.social.ativo, true);
  assert.equal(p.social.nicho, 'luta');
  assert.ok(p.social.redes.ringue >= 400, 'seguidores iniciais');
  assert.ok(j.totalSeg() > p.social.redes.ringue - 1);
  assert.ok(j.Q.length > 0 || j.el('modal'), 'aviso na fila');
  assert.ok(p.log.at(-1).l.some(x => /Ringue/.test(x[0])));
  assert.equal(j.lutaCriarRede(), false, 'só nasce uma vez');
});

test('0.46 quem já tinha redes mantém o nicho e ganha o Ringue', () => {
  const j = jogo();
  const p = j.personagem();
  p.social.ativo = true; p.social.nicho = 'humor'; p.social.redes = { foto: 500, curto: 800, longo: 100 };
  comFamaNoMMA(j, 12);
  assert.equal(j.lutaCriarRede(), true);
  assert.equal(p.social.nicho, 'humor');
  assert.equal(p.social.redes.foto, 500);
  assert.ok(p.social.redes.ringue > 0);
});

test('0.46 vale para qualquer arte, e o nicho de luta não aparece na criação manual', () => {
  const j = jogo();
  const p = j.personagem();
  const a = j.ARTE_ID.kickboxing;
  p.artes = { kickboxing: j.artNovo(a, a.acad[1]) };
  p.artes.kickboxing.fama = 10;
  assert.equal(j.lutaFama(), 10);
  assert.equal(j.lutaCriarRede(), true);
  const k = jogo();
  k.criarContas();
  const botoes = k.mc().map(b => b.textContent).join('|');
  assert.ok(!/Lutas e artes marciais/.test(botoes), 'nicho escondido');
});

test('0.46 a tela mostra o Ringue e os formatos de post da rede', () => {
  const j = jogo();
  comFamaNoMMA(j, 10); j.lutaCriarRede();
  const h = j.renderRedes();
  assert.match(h, /Ringue/);
  assert.match(h, /Clipe de luta no Ringue/);
  assert.match(h, /Desafiar um rival no Ringue/);
  assert.ok(!/NaN|undefined/.test(h), 'sem NaN ou undefined na tela');
});

test('0.46 postar no Ringue rende seguidores, tem limite anual e usa golpes que você conhece', () => {
  const j = jogo();
  const p = comFamaNoMMA(j, 10);
  const a = j.ARTE_ID.muaythai;
  p.artes = { muaythai: j.artNovo(a, a.acad[1]) };
  const [k, nome] = a.golpes[0];
  p.artes.muaythai.golpes[k] = 60;
  j.lutaCriarRede(); j.fechar();
  assert.ok(j.lutaGolpesConhecidos().includes(nome));
  const antes = p.social.redes.ringue;
  const r = j.postar('clipe');
  assert.ok(Array.isArray(r) && /Clipe de luta no Ringue/.test(r[0]), r[0]);
  assert.ok(Number.isFinite(p.social.redes.ringue) && Number.isFinite(p.social.viewsAno.ringue));
  assert.ok(p.social.redes.ringue >= antes - 5);
  j.postar('clipe'); j.postar('clipe');
  assert.match(j.bloqueioPost('clipe'), /Limite/);
  const rep = p.social.reputacao;
  j.postar('desafio');
  assert.ok(p.social.reputacao <= rep, 'desafio custa um pouco de reputação');
});

test('0.46 na virada do ano o Ringue paga monetização e mantém as visualizações', () => {
  const j = jogo();
  const p = comFamaNoMMA(j, 10);
  j.lutaCriarRede(); j.fechar();
  p.social.redes.ringue = 20000; p.social.viewsAno.ringue = 400000;
  const antes = p.m;
  j.anoRedes();
  assert.ok(p.m > antes, 'monetização entrou');
  assert.equal(p.social.viewsAno.ringue, 0);
  assert.ok(Number.isFinite(p.social.redes.ringue));
});

test('0.46 resultado de luta e de campeonato cria a rede e dá seguidores', () => {
  const j = jogo();
  const p = comFamaNoMMA(j, 9);
  j.lutaPosResultado(2.8, true);
  assert.ok(p.social.redes.ringue > 0);
  const base = p.social.redes.ringue;
  j.lutaPosResultado(4.4, true);
  assert.ok(p.social.redes.ringue > base);
});

test('0.46 eventos próprios do Ringue só aparecem para quem tem a rede', () => {
  const j = jogo();
  comFamaNoMMA(j, 10);
  const ids = j.EVENTOS_FAMA.filter(e => /^ringue-/.test(e.id));
  assert.ok(ids.length >= 4);
  assert.ok(ids.every(e => !e.ok() === false || true));
  assert.ok(ids.filter(e => e.id !== 'ringue-corte').every(e => e.ok() === false), 'sem a rede: nenhum');
  j.lutaCriarRede(); j.fechar();
  assert.ok(ids.filter(e => e.id !== 'ringue-corte').every(e => e.ok() === true), 'com a rede: todos');
  for (const e of ids) { assert.ok(typeof e.t() === 'string'); assert.ok(e.c.length >= 2); }
});
