const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 25, seed = 58, g = 'M', m = 90000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={ev:c=>eval(c),personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,occ,infoEvento,CENA,person,prepararNPC,momentoIntimo,papelPreferido,explicarMorte,
      ASS_HIST,ASS_ORD,ASS_ANO,ASS_MAX,almasLer,almasGravar,almaGuarda,assDaAlma,assFant,assQtd,assNova,assPonto,assAberto,assExamina,assSusto,assComeca,assTermina,assAuto,assOpcoes,assSessao,assFins,assEscolhe,assBloqueio,assProxima,comprarCasarao,venderCasarao,casaValor,casaPreco,abrirCasarao,anoCasarao,PAT,assumirFilho,temCasaPropria,FILME_TIPOS,filmeFicha,filmeRoteiro,filmeGuarda,filLook,filFrase,die,novoNuc,novoClima,novoFuturo,noErmo,nkConvite,anoTensao,nkTensao,nkBombas,nkEscolha,nkInicia,nkSair,nkExp,nkPasso,nkAutoExp,nkFimExp,nkExplorar,nkArc,nkFunda,nkAnoCidade,nkOps,nkMorre,nkGente,anoNk,executarNk,renderNk,NK_LUG,NK_INI,NK_ARC,NK_CEV,NK_ABR,NK_ERM,NK_COMP,NK_FAC,NK_OBRA,NK_LEI,NK_SITIO,CLIMA_MEDIDAS,ACOES_POL,climaS,anoClima,climaCrise,FUT_DESTINOS,anoFuturo,futMaquina,futEntrar,futComeca,futVolta,emFuturo,assumirFilho,npcFamilia,render,localExibido,
      folha:(k,a)=>{sheet=k;if(a)carreiraAba=a;renderSheet();return $('acts').innerHTML},fechar:()=>{open=false;Q.length=0}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(setup, ctx);
  const j = ctx.api; j.ls = ctx.localStorage;
  j.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Salvador', uf: 'Bahia', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 80, sau: 95, int: 70, apa: 60 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  j.personagem().ultimoRelatorio = {};
  return j;
}
const livres = q => q.ch.filter(c => !(typeof c[2] === 'function' ? c[2]() : c[2]));
const RUIM = /undefined|NaN|@|\{v\}|null/;
const roda = (j, esc = () => 0, max = 60) => { let n = 0; const v = []; while (j.Q.length && j.personagem().vivo && n++ < max) { const q = j.Q.shift(), L = livres(q); assert.doesNotMatch(q.t + q.ch.map(c => c[0]).join('|'), RUIM); assert.ok(L.length, q.t); v.push(q.t); L[Math.min(L.length - 1, esc(q, L))][1](); } assert.ok(n < max); return v; };

const poder = (j, pod, dom = 90, lado = 'heroi') => { const p = j.personagem(); Object.assign(p.sup, { era: 2030, pod, lado, nome: 'Teste', dom, vil: Object.fromEntries(Object.keys(j.ev('SP_VIL')).map(k => [k, 'solto'])) }); return p; };

test('golpes: cinco por poder, nomes únicos, efeitos e animações que existem', () => {
  const j = jogo({ age: 25 }); const r = j.ev("({p:Object.keys(SPOD),g:SPG,ef:Object.keys(SPG_EF),m:Object.keys(GP.M),d:Object.keys(GP.D)})"); assert.equal(r.p.length, 30); const nomes = new Set();
  const fx = (f, k) => { const [m, s, n] = f.split(':'); assert.ok(r.m.includes(m), k + ' ' + f); assert.ok(r.d.includes(s) || !/^[a-z]/.test(s), k + ' ' + f); assert.ok(+n > 0, k + ' ' + f); };
  for (const k of r.p) { const G = r.g[k]; assert.ok(G, k); assert.equal(G.g.length, 5, k); assert.equal(G.er.length, 2, k); assert.ok(G.ct, k);
    for (const [n, i, e, f, x] of G.g) { assert.ok(!nomes.has(n), n); nomes.add(n); assert.ok(i && x.length > 15, n); for (const z of e.split(' ')) assert.ok(r.ef.includes(z), n); fx(f, n); assert.doesNotMatch(n, /[{}@]/); } }
  assert.equal(nomes.size, 150); for (const [k, f] of Object.entries(j.ev('SPV_FX'))) f.forEach(z => fx(z, k));
});

test('vilões e heróis rivais: todos têm corpo, retrato e animação de ataque', () => {
  const j = jogo({ age: 25 }); const ks = j.ev('[...Object.keys(SP_VIL),...Object.keys(SP_HER)]'); assert.equal(ks.length, 18); const vis = new Set();
  for (const k of ks) { const [c, b, f] = j.ev(`[VA.inteiro('${k}'),VA.busto('${k}'),SPV_FX['${k}']]`); assert.ok(c.length > 2500 && c.length < 40000, k + ' ' + c.length); assert.doesNotMatch(c + b, /undefined|NaN|null/, k); assert.equal(f.length, 2, k); assert.equal((c.match(/<g\b/g) || []).length, (c.match(/<\/g>/g) || []).length, k); vis.add(c); } assert.equal(vis.size, 18);
  poder(j, 'fogo'); assert.match(j.ev('CENA.corpoHeroi()'), /^<svg/); assert.doesNotMatch(j.ev('CENA.corpoHeroi()'), /undefined|NaN/);
});

test('golpes: o domínio libera um por um e avisa', () => {
  const j = jogo({ age: 25 }), p = poder(j, 'gelo', 0); assert.equal(j.ev('spNovoGolpe()'), ''); const n = d => { p.sup.dom = d; return j.ev('spGolpes().filter(g=>g.ok).length'); };
  assert.equal(n(0), 1); assert.equal(n(20), 2); assert.match(j.ev('spNovoGolpe()'), /Chão liso/); assert.equal(j.ev('spNovoGolpe()'), ''); assert.equal(n(40), 3); assert.equal(n(60), 4); assert.equal(n(90), 5); assert.match(j.ev('spNovoGolpe()'), /supremo.*Era glacial/i);
  const L = j.ev("(()=>{P.sup.dom=10;const L=spLuta('cupim');L.en=3;spTurno(L,'g4',1,()=>.5);return L})()"); assert.equal(L.g, null); assert.equal(L.en, 3);
});

test('golpes: cada um dos 150 roda em qualquer precisão, com texto limpo', () => {
  const j = jogo({ age: 25 }); for (const k of j.ev('Object.keys(SPG)')) { const p = poder(j, k); for (let z = 0; z < 5; z++) for (const q of [0, .3, 1]) { const L = j.ev(`(()=>{const L=spLuta('tremor');L.en=3;L.hp=60;spTurno(L,'g${z}',${q},()=>.5);return L})()`); assert.equal(L.g.z, z); assert.ok(L.dano > 0); assert.ok(L.en >= 0 && L.en <= 3); assert.doesNotMatch(L.txt, RUIM, k + z); assert.ok(Number.isFinite(L.v) && Number.isFinite(L.hp)); } }
});

test('golpes: cada efeito faz o que promete', () => {
  const j = jogo({ age: 25 }); const usa = (pod, z, pre = '') => { poder(j, pod); return j.ev(`(()=>{const L=spLuta('ultimo');L.en=3;${pre}const hp=L.hp,civ=L.civ;spTurno(L,'g${z}',1,()=>.9);L.hp0=hp;return L})()`); };
  let L = usa('fogo', 1); assert.equal(L.dt, 2); assert.ok(L.dot > 0); L = usa('gelo', 2, "L.int='ataque';"); assert.equal(L.lev, 0); assert.ok(L.imu > 0);
  L = usa('regen', 1, 'L.hp=40;'); assert.ok(L.cura > 10); L = usa('raio', 3); assert.equal(L.en, 2); L = usa('voo', 3); assert.ok(L.salvos > 0); L = usa('gelo', 1); assert.equal(L.qb, 2); L = usa('voo', 1); assert.equal(L.fr, 2);
  const forte = usa('campo', 1, "L.int='golpao';L.imu=0;"); assert.equal(forte.int !== 'golpao', true);
  const a = usa('campo', 1, "L.int='ataque';").lev, b = usa('campo', 0, "L.int='ataque';").lev; assert.ok(a < b * .5, a + ' ' + b);
  poder(j, 'gelo'); const t = j.ev("(()=>{const L=spLuta('ultimo');L.hp=L.hpM=9999;let s=0;for(let i=0;i<10;i++){L.en=3;L.v=9999;L.int='ataque';spTurno(L,'g2',1,()=>.9);if(L.tB.includes('perdeu a vez'))s++}return s})()"); assert.ok(t >= 2 && t <= 4, 'atordoar não vira trava: ' + t);
});

test('golpes: prática rende estrelas, e poder ruim também luta', () => {
  const j = jogo({ age: 25 }), p = poder(j, 'lesma'); j.ev('spUsos()')[0] = 9; assert.equal(j.ev('spGolpes()[0].est'), 2); p.sup.pod = 'voo'; assert.equal(j.ev('spGolpes()[0].est'), 0);
  const v = pod => { let n = 0; for (let i = 0; i < 30; i++) { const k = jogo({ age: 25, seed: Math.imul(i * 31 + 5, 2654435761) >>> 0 }); poder(k, pod, 95); if (k.ev("spAuto('baronesa').fim") === 'vitoria') n++; } return n; }; const f = v('forca'), l = v('lesma'); assert.ok(f >= 25 && l >= 8, f + ' ' + l);
});

test('aba Poderes mostra retratos, cartazes e golpes; a sala não gasta o ano', () => {
  const j = jogo({ age: 25 }), p = poder(j, 'fogo', 40); p.sup.vil.mare = 'preso'; let h = j.ev('renderSuper()'); assert.match(h, /sp-vl/); assert.match(h, /class="preso"/); assert.match(h, /Bola de fogo/); assert.match(h, /Libera com 60%/); assert.doesNotMatch(h, /undefined|NaN/);
  p.sup.pod = null; h = j.ev('renderSuper()'); assert.match(h, /Procurados/); assert.match(h, /sp-cz/); p.sup.pod = 'fogo'; const n = p.sup.a.n; j.ev("open=false;Q.length=0;executarSuper('sp:sala')"); assert.equal(p.sup.a.n, n);
  j.Q.length = 0; p.sup.pod = null; j.ev('open=false;spCivil()'); assert.match(j.Q[0].vis, /class="vl/);
});

test('save antigo de herói continua valendo', () => {
  const j = jogo({ age: 30 }), p = poder(j, 'som', 70); delete p.sup.gu; delete p.sup.gk; delete p.sup.gn; const q = j.ev('migrate(JSON.parse(JSON.stringify(P)))'); assert.equal(q.sup.pod, 'som'); assert.equal(j.ev('spNovoGolpe()'), ''); assert.equal(j.ev('spGolpes().length'), 5);
});
