const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 25, seed = 56, g = 'M', m = 90000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,occ,infoEvento,CENA,person,prepararNPC,momentoIntimo,papelPreferido,explicarMorte,
      SPOD,SP_VIL,SP_HER,SPOR,SPEV,SPPAT,SPCRI,SPCIV,SP_NOMES,spOrigem,spAcidente,spGanhar,spLuta,spTurno,spFimLuta,spAuto,spEnfrentar,spOps,spMorre,spComecaEra,spDiaDoClarao,spCivil,spEvento,anoSuper,executarSuper,renderSuper,spTitulo,spAba,
      folha:(k,a)=>{sheet=k;if(a)carreiraAba=a;renderSheet();return $('acts').innerHTML},fechar:()=>{open=false;Q.length=0}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(setup, ctx);
  const j = ctx.api;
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

test('30 poderes, 10 deles ruins, com textos, nomes e números válidos', () => {
  const j = jogo(), L = Object.entries(j.SPOD); assert.equal(L.length, 30); assert.equal(L.filter(x => x[1].r).length, 10);
  for (const [k, p] of L) { for (const v of [p.a, p.d, p.s, p.f]) assert.ok(v >= 0 && v <= 10, k); assert.ok(p.x && p.ac && p.tr[1] > 0, k); assert.equal(j.SP_NOMES[k].length, 3, k); }
  const med = r => { const M = L.filter(x => x[1].r === r); return M.reduce((s, x) => s + x[1].a + x[1].d + x[1].s, 0) / M.length; }; assert.ok(med(false) > med(true) * 1.8);
});

test('acidentes de origem: só a escolha perigosa dá poder, fere ou mata', () => {
  const j0 = jogo(); assert.ok(j0.SPOR.length >= 10); const r = { poder: 0, nada: 0, morte: 0 }, tipos = new Set();
  for (const e of j0.SPOR) for (let s = 1; s <= 14; s++) {
    const j = jogo({ seed: Math.imul(s * 97 + e[0].length * 13 + j0.SPOR.indexOf(e), 2654435761) >>> 0 }), p = j.personagem(); assert.equal(j.spOrigem(e[0]), true); const q = j.Q.shift(); assert.match(q.ch.at(-1)[0], /risco de morte/);
    if (s === 1) { for (const c of q.ch.slice(0, -1)) assert.doesNotMatch(String(c[1]()[0]), RUIM); assert.equal(p.sup.pod, null); }
    q.ch.at(-1)[1](); if (!p.vivo) r.morte++; else if (p.sup.pod) { r.poder++; tipos.add(p.sup.pod); assert.ok(p.sup.era, 'poder começa a era'); } else r.nada++;
  }
  assert.ok(r.poder > r.nada * 4 && r.morte > 0 && r.nada > 0, JSON.stringify(r)); assert.ok(tipos.size >= 24, 'poder aleatório: ' + tipos.size);
});

test('vilões existem sem herói e atacam gente comum', () => {
  const j = jogo(), p = j.personagem(); assert.equal(j.spAba(), false); j.spDiaDoClarao(); roda(j); assert.equal(p.sup.pod, null); assert.ok(Object.values(p.sup.vil).length >= 5); assert.match(j.folha('c', 'sup'), /Procurar um acidente/);
  for (let i = 0; i < 40; i++) { p.s.sau = 95; if (!p.vivo) break; assert.equal(j.spCivil(), true); roda(j, () => i % 2); }
});

test('batalha: força, defesa, interrupção e resultado', () => {
  const vit = (dom, vil, pod = 'forca') => { let v = 0; for (let i = 0; i < 40; i++) { const j = jogo({ seed: Math.imul(i * 31 + 5, 2654435761) >>> 0 }), p = j.personagem(); Object.assign(p.sup, { era: 2030, pod, lado: 'heroi', nome: 'Teste', dom, vil: { [vil]: 'solto' } }); if (j.spAuto(vil).fim === 'vitoria') v++; } return v; };
  const a = vit(10, 'cupim'), b = vit(10, 'ultimo'), c = vit(95, 'ultimo'), d = vit(50, 'tremor', 'lesma'); if (process.env.VER) console.log({ a, b, c, d });
  assert.ok(a >= 25 && b <= 10 && c > b + 10 && d <= 14, JSON.stringify({ a, b, c, d }));
  const j = jogo(), p = j.personagem(); Object.assign(p.sup, { era: 2030, pod: 'forca', lado: 'heroi', dom: 50, vil: { tremor: 'solto' } });
  const L = j.spLuta('tremor'); L.int = 'golpao'; const h = L.hp; j.spTurno(L, 'defesa', 1, () => .5); const def = h - L.hp; const M = j.spLuta('tremor'); M.int = 'golpao'; j.spTurno(M, 'golpe', 1, () => .5); assert.ok(M.hpM - M.hp > def * 2.5); const N = j.spLuta('tremor'); N.int = 'golpao'; j.spTurno(N, 'poder', 1, () => .5); assert.equal(N.hp, N.hpM);
  const V = j.spLuta('tremor'); V.fim = 'vitoria'; V.v = 0; j.spFimLuta(V); assert.equal(p.sup.vil.tremor, 'preso'); assert.ok(p.sup.fama > 0);
});

test('situações, patrulhas e golpes rodam em todas as opções e lados', () => {
  for (const g of ['M', 'F']) for (const lado of ['heroi', 'vilao', 'oculto']) {
    const j = jogo({ g }), base = JSON.stringify(j.personagem());
    for (const L of [j.SPEV, j.SPPAT, j.SPCRI]) for (const e of L) for (let i = 0; i < e[3].length; i++) for (let s = 1; s < 4; s++) {
      j.carregar({ ...JSON.parse(base), seed: s * 77 + i, rng21: s * 9999 + i }); const p = j.personagem(); Object.assign(p.sup, { era: 2030, pod: 'fogo', lado, nome: 'Brasa', dom: 40 });
      const [l, f] = j.spOps(e[3])[i]; assert.doesNotMatch(l, RUIM); const r = f(); if (p.vivo) assert.doesNotMatch(String(r[0]), RUIM, e[0]); else { assert.match(l, /risco de morte/, e[0]); assert.doesNotMatch(p.morte.causa, RUIM); } j.fechar();
    }
  }
  const j = jogo(); for (const e of j.SPCIV) assert.ok(e[3].some(o => o.length === 3 && !(o[1].m < 0)), e[0]);
});

test('cada morte de herói tem a sua cena, com três planos que desenham', () => {
  const ks = Object.keys(jogo().CENA.R).filter(k => k.startsWith('sup')), vistas = new Set(); assert.ok(ks.length >= 15);
  const casos = [['heroi', 'voo', ['segurando um prédio', 'sob os escombros', 'levando uma bomba para longe', 'empurrando um asteroide', 'segurando uma onda', 'segurando um trem', 'atingid@ por um raio', 'congelad@ em combate', 'numa armadilha', 'fora de controle', 'derrotad@ por um supervilão', 'numa máquina clandestina']], ['heroi', 'chorume', ['derrotad@ por um supervilão']], ['vilao', 'fogo', ['derrotad@ por heróis']], ['', null, ['antes de o poder despertar', 'filmando de perto demais', 'reagindo a um supervilão']]];
  for (const g of ['M', 'F']) for (const [lado, pod, ds] of casos) for (const d of ds) {
    const j = jogo({ g }), p = j.personagem(); Object.assign(p.sup, { era: 2030, pod, lado, nome: pod ? 'Brasa' : '', cor: '#ff0000' }); j.spMorre(d); assert.equal(p.vivo, false);
    const k = j.CENA.chave(p.morte.causa); assert.ok(k.startsWith('sup'), p.morte.causa + ' → ' + k); vistas.add(k); assert.doesNotMatch(p.morte.causa + p.morte.porque, RUIM);
    for (const pl of j.CENA.planos(k, p.morte.causa)) { const svg = j.CENA.desenhar(pl); assert.ok(svg.length > 400); assert.doesNotMatch(svg, /undefined|NaN/, k); assert.doesNotMatch(pl.leg(p.morte.causa), RUIM); }
  }
  assert.deepEqual(ks.filter(k => !vistas.has(k)), []);
});

test('aba Poderes: todos os lados, limite do ano e troca de poder', () => {
  const j = jogo({ m: 2e6 }), p = j.personagem(); j.spGanhar('voo'); roda(j); assert.equal(p.sup.lado, 'heroi'); assert.ok(p.sup.nome); assert.match(j.occ(), /./);
  for (const l of ['heroi', 'vilao', 'oculto']) { p.sup.lado = l; assert.doesNotMatch(j.folha('c', 'sup'), RUIM, l); } p.sup.lado = 'heroi';
  for (let i = 0; i < 14; i++) { p.s.sau = 95; j.fechar(); j.executarSuper('sp:treino'); } assert.equal(p.sup.a.n, 10); assert.ok(p.sup.dom > 50); j.fechar(); assert.equal(j.executarSuper('sp:patrulha'), false);
  let muda = 0, tira = 0; for (let s = 1; s < 40; s++) { const k = jogo({ seed: Math.imul(s, 2654435761) >>> 0 }), q = k.personagem(); Object.assign(q.sup, { era: 2030, pod: 'lesma', lado: 'heroi', nome: 'Atchim' }); assert.equal(k.executarSuper('sp:troca'), true); k.Q.shift().ch[0][1](); if (q.vivo) { if (!q.sup.pod) tira++; else { assert.notEqual(q.sup.pod, 'lesma'); muda++; } } } assert.ok(muda > 15 && tira > 1);
  assert.equal(j.infoEvento('Super · 🦸 Um nome', '').tag, 'Super');
});

test('papel na hora H: três opções, só entre adultos, e a combinação conta', () => {
  const j = jogo({ g: 'M' }), novo = () => { const n = j.prepararNPC({ ...j.person('M', 27, 1), rel: 80 }, 'Amigo(a)'); n.romance = 80; return n; }; const n = novo();
  j.momentoIntimo(n, 'Noite a dois', null, { k: 'casa', n: 'Na sua casa', fel: 1 }); let q = j.Q.shift(); assert.equal(q.ch.length, 3); assert.match(q.ch[0][0], /ativo/); assert.match(q.ch[1][0], /passivo/); assert.match(q.ch[2][0], /Revezar/);
  q.ch[1][1](); q = j.Q.shift(); assert.match(q.x, /Camisinha/); const r = q.ch[1][1](); assert.doesNotMatch(r[0], RUIM); assert.equal(n.papelVisto, true); assert.equal(j.personagem().intimo.papel.passivo, 1);
  const f = jogo({ g: 'F' }), m = f.prepararNPC({ ...f.person('F', 27, 1), rel: 80 }, 'Amigo(a)'); f.momentoIntimo(m, 'Noite', null, { k: 'casa', n: 'Na sua casa', fel: 1 }); assert.match(f.Q[0].ch[0][0], /ativa/);
  const t = jogo({ age: 17 }); t.momentoIntimo(novo(), 'Noite', null, { k: 'casa', n: 'Casa', fel: 1 }); assert.equal(t.Q.length, 0);
});

test('vidas com poder e com a era ligada atravessam os anos', () => {
  for (let s = 1; s <= 6; s++) { const j = jogo({ seed: s * 211, age: 18 }), p = j.personagem(); j.spComecaEra(); if (s % 2) { j.spGanhar(); roda(j, () => s % 3); } for (let a = 0; a < 14 && j.personagem().vivo; a++) { j.fechar(); j.ageUp(); let k = 0; while (j.Q.length && j.personagem().vivo && k++ < 200) { const q = j.Q.shift(); if (/^Super ·/.test(q.t)) assert.doesNotMatch(q.x + q.ch.map(c => c[0]).join(), RUIM, q.t); if (q.ch?.length) (livres(q)[a % 2] || livres(q)[0] || q.ch[0])[1](); } } assert.ok(Number.isFinite(p.s.sau)); }
});
