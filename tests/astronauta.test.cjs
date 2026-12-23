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

const lib = j => { j.Q.length = 0; j.ev('open=false'); };
const ast = (j, k) => { lib(j); return j.ev(`executarAcao('ast:${k}')`); };
const pronto = (j, via = 'nasa') => { const p = j.personagem(); Object.assign(p.ax, { on: 1, as: 95, en: 95, vo: 1200, md: 60, li: 95, ex: 6, mes: { ini: p.ano0 ?? 2026, onde: 'br' }, cid: 2 }); p.ed = 3; p.cur = 'Engenharia Aeroespacial'; p.condicionamento = 85; p.s.sau = 95; p.s.int = 95; return p; };
const astro = (j, mis = []) => { const p = pronto(j); p.ax.fase = 3; p.ax.cap = 'Jurema'; p.ax.um = 0; for (const k of j.ev('Object.keys(AX_TR)')) p.ax.tr[k] = 80; p.ax.mis = mis.map(k => ({ k, ano: 2050, nota: 80, est: 4, dias: 10, tr: [0] })); p.ax.vi = mis.length; if (mis.includes('porta')) { p.ax.gal = j.ev('axGalNova()'); p.ax.sinal = 1; } return p; };

test('eventos do astronauta: mais de 60 antes e mais de 60 depois do espaço', () => {
  const j = jogo({ age: 30 }), r = j.ev('({a:AX_ANTES,d:AX_DEPOIS,e:AX_ESP})'); assert.ok(r.a.length >= 60, String(r.a.length)); assert.ok(r.d.length >= 60, String(r.d.length)); assert.ok(r.e.length >= 40);
  const p = astro(j, ['iss', 'porta']); p.ax.m = null; const ids = new Set();
  for (const [L, t0] of [[r.a, 2], [r.d, 2], [r.e, 2]]) for (const e of L) { const id = e[0] + e[1]; assert.ok(!ids.has(id), id); ids.add(id); assert.ok(e[3].length > 30, id); assert.ok(e[4].length >= 1, id); }
  const cond = j.ev('Object.keys(AX_COND)'); for (const k of cond) assert.ok([...r.a, ...r.d].some(e => e[0] === k), 'condição sem evento: ' + k);
});

test('toda opção de todo evento funciona e dá texto limpo', () => {
  for (const g of ['M', 'F']) { const j = jogo({ age: 40, g, m: 9e6 }), p = astro(j, ['iss', 'porta']); p.par = { n: 'Lia Souza', g: 'F', a: 40, rel: 60, vivo: true };
    for (const nome of ['AX_ANTES', 'AX_DEPOIS', 'AX_ESP', 'AX_SUP']) { const n = j.ev(nome + '.length'); for (let i = 0; i < n; i++) { const q = j.ev(`${nome}[${i}][4].length`);
      for (let o = 0; o < q; o++) for (let z = 0; z < 2; z++) { p.vivo = true; p.s.sau = 95; p.ax.m = nome === 'AX_ESP' ? { k: 'iss', i: 2, ci: 40, mo: 60, ca: 80, ev: [], tr: [1, 2], q: {} } : null; const r = j.ev(`(()=>{const o=axOps(${nome}[${i}][4])[${o}];return [o[0],o[1](),bcG(axTx(${nome}[${i}][3]))]})()`); if (!p.vivo) { lib(j); continue; } const t = [].concat(r[0], r[1], r[2]).join('|'); assert.doesNotMatch(t, /undefined|NaN|@|\{|null/, nome + i + ': ' + t); } } } }
});

test('efeitos usados nos eventos são todos conhecidos', () => {
  const j = jogo({ age: 30 }), ok = new Set('m f s i seg as en li os fa vo ex rd fm pa tr tr2 ci mo ca sinal re fr cas cmb sab mt'.split(' '));
  const L = j.ev('[...AX_ANTES,...AX_DEPOIS,...AX_ESP,...AX_SUP].map(e=>e[4]).concat(Object.values(AX_RACA).flatMap(r=>r.ep.map(e=>e[2])),[AX_ACHADO[2]])'); for (const ops of L) for (const o of ops) { for (const e of [o[1], o[4]]) for (const k in (e || {})) assert.ok(ok.has(k), k + ' em ' + o[0]); if ([o[1], o[4]].some(e => e?.mt)) assert.match(o[0], /risco de morte/); if (o[3] !== undefined) assert.ok(o[4], o[0]); if (o[1].tr) assert.ok(j.ev('AX_TR')[o[1].tr[0]]); }
});

test('da infância à seleção: cada passo tem requisito e a reprovação permite tentar de novo', () => {
  const j = jogo({ age: 10, m: 2000, extra: { ed: 0 } }), p = j.personagem(); assert.equal(ast(j, 'ceu'), false); assert.ok(ast(j, 'on')); assert.ok(ast(j, 'ceu')); assert.ok(p.ax.as > 4); assert.ok(ast(j, 'oba')); assert.equal(ast(j, 'oba'), false, 'uma por ano'); ast(j, 'ing'); assert.equal(ast(j, 'ing'), false, 'três ações por ano'); assert.equal(ast(j, 'sel:nasa'), false);
  const k = jogo({ age: 30, m: 9e6 }), q = pronto(k); q.ax.cid = 0; assert.match(k.ev("axMotSel('nasa')"), /cidadania/); while (k.ev("axProx('aeb')") !== k.ev('year()')) q.age++; assert.equal(k.ev("axMotSel('aeb')"), ''); q.cur = 'Direito'; assert.match(k.ev("axMotSel('aeb')"), /diploma/i); q.cur = 'Medicina'; q.justica = { condenacoes: 1, absolvicoes: 0 }; assert.match(k.ev("axMotSel('aeb')"), /condena/);
  let ok = 0; for (let s = 0; s < 60; s++) { const z = jogo({ age: 30, seed: s * 7919 + 5 }); pronto(z); if (z.ev("axSelAuto('nasa')")) { ok++; assert.equal(z.personagem().ax.fase, 2); assert.ok(!z.personagem().job); } else { assert.equal(z.personagem().ax.fase, 0); assert.match(z.ev("axMotSel('nasa')"), /Nova tentativa|edital/); } } assert.ok(ok > 40, String(ok));
  let fr = 0; for (let s = 0; s < 60; s++) { const z = jogo({ age: 30, seed: s * 7919 + 5 }), w = pronto(z); Object.assign(w.ax, { as: 25, li: 10, ex: 2, vo: 0, md: 0, en: 60 }); if (z.ev("axSelAuto('nasa')")) fr++; } assert.ok(fr < 8, 'currículo fraco quase nunca passa: ' + fr);
});

test('residência, juramento e mestrado seguem os prazos', () => {
  const j = jogo({ age: 26, m: 9e6 }), p = pronto(j); Object.assign(p.ax, { cid: 0, mes: null, vo: 0 }); assert.ok(ast(j, 'mes:eua')); assert.equal(j.ev('axMesOk()'), false); p.age += 2; assert.ok(j.ev('axMesOk()')); for (let i = 0; i < 9 && !p.ax.gc; i++) { p.age++; ast(j, 'gc'); } assert.ok(p.ax.gc); assert.equal(ast(j, 'cid'), false); p.age = p.ax.gc + 5 - (p.ano0 ?? 2026); assert.ok(ast(j, 'cid')); assert.equal(p.ax.cid, 2);
});

test('treinamento: oito módulos, dois anos e broche de prata', () => {
  const j = jogo({ age: 30, m: 9e6 }), p = pronto(j); p.ax.fase = 2; p.ax.trA = j.ev('year()'); const m = j.ev('Object.keys(AX_TR)'); assert.equal(m.length, 8);
  for (let a = 0; a < 4 && p.ax.fase === 2; a++) { for (const k of m) assert.ok(ast(j, 'tr:' + k), k); assert.equal(ast(j, 'tr:dec'), false); p.age++; lib(j); j.ev('anoAstro()'); if (p.ax.fase === 3) assert.match(j.Q.map(q => q.t).join(), /broche de prata/i); } assert.equal(p.ax.fase, 3); const q = j.Q.find(x => /broche/.test(x.t)); assert.match(q.vis, /<svg/); q.ch[0][1](); assert.ok(p.ax.cap);
});

test('missões: ordem, um voo por ano, corpo e radiação', () => {
  const j = jogo({ age: 35, m: 9e6 }), p = astro(j); assert.match(j.ev("axMotMis('lua')"), /Antes/); assert.equal(j.ev("axMotMis('iss')"), ''); assert.ok(ast(j, 'mis:iss')); assert.equal(p.ax.m, null); assert.equal(p.ax.mis.length, 1); assert.ok(p.ax.os < 100 && p.ax.rd > 0); assert.match(j.ev("axMotMis('lua')"), /por ano/);
  for (const k of ['lua', 'base', 'marte']) { p.age++; p.ax.os = 100; p.s.sau = 95; assert.equal(ast(j, 'mis:porta'), false); assert.ok(ast(j, 'mis:' + k), k + ' ' + j.ev(`axMotMis('${k}')`)); assert.ok(p.vivo); } assert.equal(p.ax.sinal, 1); p.age++; p.ax.os = 100; p.s.sau = 95; assert.ok(ast(j, 'mis:porta')); assert.ok(p.ax.gal); assert.equal(p.ax.gal.sis.length, 30);
  p.ax.os = 40; p.age++; assert.match(j.ev("axMotMis('iss')"), /Ossos/); p.ax.os = 100; p.ax.rd = 100; assert.match(j.ev("axMotMis('iss')"), /radiação/);
});

test('etapas da missão uma a uma, com voo abortado, acidente e fim', () => {
  let ab = 0, mortes = 0; for (let s = 1; s < 40; s++) { const j = jogo({ age: 35, m: 9e6, seed: s * 104729 }), p = astro(j, ['iss']); const k = ['lua', 'marte', 'base'][s % 3]; p.ax.mis.push({ k: 'lua', est: 3 }, { k: 'base', est: 3 }); j.ev(`axComeca('${k}')`);
    let n = 0; while (p.ax.m && p.vivo && j.ev('axEtapa()') && n++ < 30) { const e = j.ev('axEtapa()'); if (['dec', 'aco', 'pou', 'eva', 'ret'].includes(e)) { const r = j.ev(`axMini('${e}',${s % 5 === 0 && e !== 'dec' ? .02 : s % 11 === 0 ? .05 : .8},{perdido:${s % 5 === 0}})`); if (p.vivo) assert.doesNotMatch(r[0], RUIM); if (r[2] === 'fim') { ab++; break; } } else if (e === 'ev') { const id = j.ev('(()=>{const e=axSitu();axUsaSitu(e);return e[1]+e[0]})()'); assert.ok(p.ax.m.ev.filter(x => x === id).length === 1, 'situação repetida na mesma missão: ' + id); } if (p.vivo && p.ax.m) j.ev('axAvanca()'); }
    if (!p.vivo) { mortes++; assert.match(p.morte.causa, /acidente espacial/); assert.match(j.ev(`CENA.chave(P.morte.causa)`), /^ax/); } else if (p.ax.m) { const r = j.ev('axFimMissao()'); assert.ok(r.est >= 1 && r.est <= 5); } } assert.ok(ab > 0); assert.ok(mortes < 12, String(mortes));
});

test('o ano vira no meio da missão sem travar', () => {
  for (const k of ['iss', 'gal']) { const j = jogo({ age: 36, m: 9e6 }), p = astro(j, ['iss', 'lua', 'base', 'marte', 'porta']); if (k === 'gal') j.ev('axGalParte()'); else j.ev("axComeca('iss')"); assert.equal(j.ev("executarAcao('cat:pe')"), false); const a = p.age; lib(j); j.ageUp(); assert.equal(p.age, a + 1); assert.equal(p.ax.m, null); assert.equal(p.ax.mis.at(-1).k, k); }
});

test('galáxia: todo mundo alcançável, 14 povos, um deles perto da Porta', () => {
  for (let s = 1; s < 40; s++) { const j = jogo({ age: 40, seed: s * 7919 }); const g = j.ev('axGalNova()'); const rs = g.sis.map(x => x.r).filter(Boolean); assert.equal(new Set(rs).size, 14); assert.equal(new Set(g.sis.map(x => x.n)).size, 30); assert.equal(g.sis.filter(x => x.ru).length, 9); const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), v = new Set([g.pos]), f = [g.pos]; while (f.length) { const i = f.pop(); g.sis.forEach((x, k) => { if (!v.has(k) && d(x, g.sis[i]) <= 26) { v.add(k); f.push(k); } }); } assert.equal(v.size, 30); assert.ok(g.sis.some((x, i) => i !== g.pos && x.r && x.r !== 'prim' && d(x, g.sis[g.pos]) <= 26), 'povo no primeiro salto'); }
});

test('expedição completa: saltos, contato, conversas, presentes, tratado, bichos e Conselho', () => {
  const j = jogo({ age: 40, m: 9e7 }), p = astro(j, ['iss', 'porta']), g = p.ax.gal; j.ev('axGalParte()'); assert.equal(g.cmb, 5); const i = g.sis.findIndex((x, n) => j.ev(`axPodeIr(${n})`)); assert.ok(j.ev(`axSalta(${i})`)); assert.equal(g.cmb, 4); assert.equal(g.ac, 3);
  for (const k of j.ev('AX_ORDR')) { g.pos = g.sis.findIndex(x => x.r === k); const r0 = j.ev(`axContatoFim('${k}',3)`); assert.doesNotMatch(r0[0], RUIM); const r = g.rac[k]; assert.ok(r.rel > 20); const R = j.ev(`AX_RACA['${k}']`); assert.equal(R.gos.length, 2); assert.equal(R.ep.length, 3);
    for (const it of j.ev('Object.keys(AX_PRES)')) { const a = r.rel, z = j.ev(`axPresente('${k}','${it}')`); assert.doesNotMatch(z.join(), RUIM); if (R.gos.some(x => x[0] === it)) assert.ok(r.rel > a || a >= 100); if (R.od[0] === it) assert.ok(r.rel < a); assert.equal(j.ev(`axPresente('${k}','${it}')`), null); }
    for (let e = 0; e < 3; e++) for (let o = 0; o < R.ep[e][2].length; o++) { p.vivo = true; g.conv = k; g.casco = 100; p.s.sau = 95; const z = j.ev(`axOps(AX_RACA['${k}'].ep[${e}][2])[${o}][1]()`); if (p.vivo) assert.doesNotMatch([].concat(z).join() + R.ep[e][1].replace(/@/g, ''), RUIM, k + e + o); lib(j); } p.vivo = true; if (!r.ep.length) r.ep.push(0, 1, 2); }
  p.ax.m ??= { k: 'gal' }; const com = j.ev('AX_ORDR').filter(k => k !== 'prim').slice(0, 5); assert.equal(j.ev('axPodeConselho()'), false); for (const k of com) { g.rac[k].rel = 60; assert.equal(j.ev(`axFazTrat('${k}','com')`), null); g.rac[k].rel = 80; assert.ok(j.ev(`axFazTrat('${k}','com')`)); } assert.ok(j.ev('axPodeConselho()')); lib(j); j.ev("axConselho('Fim.')"); assert.equal(g.fim, 1); assert.ok(j.Q.length); assert.equal(j.ev('axPodeConselho()'), false);
  let n = 0; for (const [x, s] of g.sis.entries()) { g.pos = x; for (let z = 0; z < 12; z++) { const b = j.ev('axAchaBicho()'); if (!b) break; p.s.sau = 95; j.ev(`axPegaBicho(axAchaBicho(),'obs')`); } n += g.bic.filter(b => b.s === x).length; assert.ok(g.bic.filter(b => b.s === x).length <= s.v); } assert.ok(n > 20); const m0 = p.m; j.ev('axAnoGal()'); assert.ok(p.m > m0); lib(j); const f = j.ev('axGalFim()'); assert.ok(f.est >= 1); assert.equal(p.ax.m, null);
});

test('ruínas: cinco fragmentos revelam O Começo', () => {
  const j = jogo({ age: 40 }), p = astro(j, ['iss', 'porta']), g = p.ax.gal, o = g.sis.findIndex(x => x.oc); assert.equal(j.ev(`axVe(P.ax.gal.sis[${o}])`), false); const L = g.sis.map((x, i) => i).filter(i => g.sis[i].ru); g.pos = L[0]; assert.match(j.ev('axRuina(false)')[0], /fechou/); for (const i of L.slice(1, 6)) { g.pos = i; j.ev('axRuina(true)'); } assert.equal(g.fr, 5); assert.equal(j.ev(`axVe(P.ax.gal.sis[${o}])`), true);
});

test('arte: cenas, mundos, povos, criaturas e emblemas sem defeito', () => {
  const j = jogo({ age: 40 }); const bom = (h, k) => { assert.doesNotMatch(h, /undefined|NaN|null/, k); assert.equal((h.match(/<g\b/g) || []).length, (h.match(/<\/g>/g) || []).length, k); assert.ok(h.length > 600, k); };
  for (const k of j.ev('Object.keys(AXA.VIS)')) bom(j.ev(`axVis('${k}')`), k); for (const k of j.ev('Object.keys(AX_MIS).concat("gal")')) { bom(j.ev(`axEmblema('${k}',3)`), k); } for (const k of j.ev('Object.values(AX_MIS).map(m=>m.vis)')) assert.ok(j.ev('AXA.VIS')[k], k); for (const b of j.ev('Object.keys(AX_BIO)')) { bom(j.ev(`AXA.cena('${b}',5)`), b); if (b !== 'porta') bom(j.ev(`AXA.planeta('${b}',5,1)`), b); }
  for (const k of j.ev('AX_ORDR')) bom(j.ev(`AXA.povo('${k}')`), k); const v = new Set(); for (let i = 1; i < 240; i++) { const h = j.ev(`AXA.bicho(axBicho(${i * 7919},'${j.ev('Object.keys(AX_BIO)')[i % 12]}'))`); bom(h, 'bicho ' + i); v.add(h.replace(/ax\d+/g, '')); } assert.ok(v.size > 230);
});

test('mortes no espaço têm cena própria e explicação', () => {
  const j = jogo({ age: 40 }); const vistos = new Set(); for (const [d, k] of [['num vazamento em órbita', 'axderiva'], ['à deriva durante uma caminhada espacial', 'axderiva'], ['num pouso forçado', 'axpouso'], ['na reentrada', 'axreent'], ['no frio da noite lunar', 'axlua'], ['numa tempestade em Marte', 'axmarte'], ['num rio de lava', 'axmundo'], ['no meio de uma guerra alienígena', 'axmundo']]) { const c = 'um acidente espacial, ' + d; assert.equal(j.ev(`CENA.chave('${c}')`), k); vistos.add(k); assert.match(j.explicarMorte(c).porque, /espaço não perdoa/); } assert.equal(vistos.size, 6);
});

test('aba, título, salário, aposentadoria, prisão, herança e save antigo', () => {
  const j = jogo({ age: 36, m: 9e6 }), p = j.personagem(); let h = j.folha('c', 'ast'); assert.match(h, /Decidir ser astronauta/); ast(j, 'on'); h = j.folha('c', 'ast'); assert.match(h, /O que a NASA pede/); assert.doesNotMatch(h, /undefined|NaN|\[object/); astro(j, ['iss', 'marte', 'porta']); h = j.folha('c', 'ast'); assert.match(h, /A galáxia/); assert.match(h, /Emblemas/); assert.doesNotMatch(h, /undefined|NaN|\[object/); assert.match(j.occ(), /interestelar/); const m = p.m; lib(j); j.ev('anoAstro()'); assert.ok(p.m > m + 400000);
  ast(j, 'apos'); const q = j.Q[0]; q.ch[0][1](); assert.equal(p.ax.fase, 4); assert.match(j.occ(), /Astronauta/); h = j.folha('c', 'ast'); assert.match(h, /Vida depois do espaço/); const old = JSON.parse(JSON.stringify(p)); delete old.ax; assert.equal(j.ev(`migrate(${JSON.stringify(old)})`).ax.fase, 0); assert.match(j.infoEvento('Espaço · 🌠 Teste', '').titulo, /Teste/);
  const k = jogo({ age: 40 }), z = astro(k, ['iss']); z.prisao = { ...z.prisao, restantes: 5 }; k.ev('anoAstro()'); assert.equal(z.ax.fase, 4);
});

test('minigames: sem tocar em nada, toda prova termina com nota válida', () => {
  const j = jogo({ age: 40 }); for (const k of ['dec', 'aco', 'pou', 'eva', 'ret', 'cen']) for (let i = 0; i < 8; i++) { const g = j.ev(`(()=>{const D=AXJ.${k},g=D.ini({hab:.5,grav:1.62});let t=0;while(!g.fim&&t<200){D.passo(g,.016,{},375,600);t+=.016}return {fim:g.fim,q:g.q,t}})()`); assert.ok(g.fim, k); assert.ok(g.q >= 0 && g.q <= 1, k + g.q); assert.ok(g.t < 150, k); }
});

test('primeiro contato: cada mensagem tem uma única resposta certa', () => {
  const j = jogo({ age: 40 }); for (let nv = 0; nv < 3; nv++) for (let i = 0; i < 120; i++) { const s = j.ev(`axSinal(${nv})`), ids = s.ops.map(o => [o.g, o.n, o.r].join()); assert.equal(s.ops.length, 4); assert.equal(new Set(ids).size, 4, 'opções repetidas'); assert.ok(s.c >= 0 && s.c < 4); assert.doesNotMatch(j.ev(`axSinal(${nv}).seq.map(g=>axGli(g,'#fff')).join('')`), /undefined|NaN/); }
});

test('perguntas: quatro respostas diferentes e uma certa', () => {
  const j = jogo({ age: 40 }); for (const t of ['nasa', 'rus']) for (let i = 0; i < 40; i++) for (const p of j.ev(`axPerguntas('${t}',5)`)) { assert.equal(new Set(p.o).size, 4, p.t); assert.ok(p.c >= 0 && p.c < 4); }
});
