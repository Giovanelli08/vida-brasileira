const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 22, seed = 55, g = 'M', m = 90000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,ACTS,occ,year,infoEvento,executarAcao,totalSeg,anoRedes,
      TW_JOGOS,TW_SETUP,TW_ROT,TW_ORG,TW_TORN,TW_PERG,TW_FALA,TWEV,twCriar,twNovo,twSeg,twPublico,twFecha,twMarcos,twBloq,twRodar,twEvento,twTorneio,twStrike,twOps,anoTwitch,executarTwitch,renderTwitch,bcOps,
      xzNovo,xzLegais,xzFaz,xzDesfaz,xzJoga,xzVolta,xzFim,xzPensa,xzSan,xzXeque,xzE,xzSimula,xzResultado,xzTorneio,xzAdvs,abrirXadrez,xzTit,
      folha:(k,a)=>{sheet=k;if(a)carreiraAba=a;renderSheet();return $('acts').innerHTML},aba:x=>{twAba=x},fechar:()=>{open=false;Q.length=0}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(setup, ctx);
  const j = ctx.api;
  j.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Salvador', uf: 'Bahia', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 80, sau: 90, int: 70, apa: 60 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  j.personagem().ultimoRelatorio = {};
  return j;
}
const livres = q => q.ch.filter(c => !(typeof c[2] === 'function' ? c[2]() : c[2]));
const roda = (j, esc = () => 0, max = 80) => { let n = 0; const v = []; while (j.Q.length && n++ < max) { const q = j.Q.shift(), L = livres(q); v.push(q.t); assert.ok(L.length, q.t); L[Math.min(L.length - 1, esc(q, L))][1](); } assert.ok(n < max); return v; };
const canal = (j, seg = 0, o = {}) => { assert.equal(j.twCriar(), true); roda(j); const p = j.personagem(); if (seg) p.social.redes.twitch = seg; Object.assign(p.tw, o); return p; };

// ----- xadrez -----
test('xadrez: contagem oficial de lances (perft) em cinco posições', () => {
  const j = jogo(), pf = (s, d) => { const L = j.xzLegais(s); if (d === 1) return L.length; let n = 0; for (const m of L) { j.xzFaz(s, m); n += pf(s, d - 1); j.xzDesfaz(s, m); } return n; };
  for (const [f, e] of [[undefined, [20, 400, 8902]], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]]])
    e.forEach((v, i) => assert.equal(pf(j.xzNovo(f), i + 1), v, (f || 'inicial') + ' nível ' + (i + 1)));
});

test('xadrez: mate, afogamento, repetição, material e notação', () => {
  const j = jogo(), lance = (s, san) => { const m = j.xzLegais(s).find(x => j.xzSan(s, x) === san); assert.ok(m, 'lance ' + san); j.xzJoga(s, m); return m; };
  let s = j.xzNovo(); for (const x of ['f3', 'e5', 'g4', 'Dh4#']) lance(s, x); assert.equal(j.xzFim(s), 'mate');
  s = j.xzNovo('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'); assert.equal(j.xzFim(s), 'afogado');
  s = j.xzNovo('8/8/4k3/8/8/3KN3/8/8 w - - 0 1'); assert.equal(j.xzFim(s), 'material');
  s = j.xzNovo(); for (let i = 0; i < 2; i++) for (const x of ['Cf3', 'Cf6', 'Cg1', 'Cg8']) lance(s, x); assert.equal(j.xzFim(s), 'repet');
  s = j.xzNovo('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'); const nomes = j.xzLegais(s).map(m => j.xzSan(s, m)); assert.ok(nomes.includes('O-O') && nomes.includes('O-O-O'));
  const antes = JSON.stringify([...s.b]), m = lance(s, 'O-O'); j.xzVolta(s, m); assert.equal(JSON.stringify([...s.b]), antes); assert.equal(s.c, 15);
  s = j.xzNovo('8/P6k/8/8/8/8/8/K7 w - - 0 1'); assert.equal(j.xzLegais(s).filter(x => x.q).length, 4);
});

test('xadrez: o adversário acha mate em um e devolve lances legais', () => {
  const j = jogo(), s = j.xzNovo('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'); assert.equal(j.xzSan(s, j.xzPensa(s, 2200)), 'Td8#');
  const t = j.xzNovo(); for (let i = 0; i < 24 && !j.xzFim(t); i++) { const m = j.xzPensa(t, i % 2 ? 500 : 1000); assert.ok(j.xzLegais(t).some(x => x.f === m.f && x.t === m.t)); j.xzJoga(t, m); }
});

test('xadrez: rating, títulos, limite do ano e torneio', () => {
  const j = jogo(), p = j.personagem(), x = j.xzE(), e = x.elo; j.xzResultado({ n: 'A', elo: e + 200 }, 1); assert.ok(x.elo > e); const d = x.elo; j.xzResultado({ n: 'B', elo: d - 200 }, 0); assert.ok(x.elo < d);
  for (let i = 0; i < 20; i++) j.xzSimula({ n: 'C', elo: 900 }); j.fechar(); j.abrirXadrez(); assert.ok(j.Q[0].ch.slice(0, 3).every(c => c[2]())); j.fechar();
  assert.equal(j.xzTorneio(), true); const v = roda(j); assert.equal(v.filter(t => /rodada/.test(t)).length, 4); assert.equal(j.xzTorneio(), false); assert.ok(p.xadrez.hist.some(h => /lugar/.test(h[1])));
  assert.equal(jogo({ age: 5 }).abrirXadrez(), false); assert.match(jogo({ g: 'F' }).xzTit(2600), /Mestra/);
});

// ----- twitch -----
test('twitch: jogos reais com dados válidos e textos completos', () => {
  const j = jogo(); assert.ok(Object.keys(j.TW_JOGOS).length >= 50);
  for (const [k, x] of Object.entries(j.TW_JOGOS)) { assert.ok(['mira', 'combo', 'tempo', 'memoria'].includes(x.q), k); assert.ok(x.pub > 0 && x.con >= 0 && x.pr >= 0 && [0, 10, 12, 14, 16, 18].includes(x.id), k); }
  assert.ok(Object.values(j.TW_JOGOS).filter(x => !x.pr).length >= 15, 'há jogos grátis para começar');
  const EF = new Set(['m', 'f', 's', 'i', 'a', 'sg', 'cr', 'cm', 'bn', 'sb', 'st']);
  assert.ok(j.TWEV.length >= 30); assert.equal(new Set(j.TWEV.map(e => e[0])).size, j.TWEV.length);
  for (const [id, , , ops] of j.TWEV) { assert.ok(ops.some(o => !(o[1].m < 0)), id + ': saída sem custo'); for (const o of ops) { assert.ok(o.length === 3 || o.length === 6, id); for (const k of [...Object.keys(o[1]), ...Object.keys(o[4] || {})]) assert.ok(EF.has(k), id + ': ' + k); } }
  for (const p of j.TW_PERG) for (const r of p[2]) assert.ok(r.length >= 5 && r.slice(1, 4).every(Number.isFinite), p[1]);
});

test('twitch: 13 anos, criação do canal e rede social própria', () => {
  const c = jogo({ age: 12 }); assert.equal(c.twCriar(), false); assert.doesNotMatch(c.folha('c'), /carr:tw/);
  for (const g of ['M', 'F']) for (let s = 1; s < 15; s++) { const j = jogo({ age: 13, g, seed: s * 71 }); j.twCriar(); for (const x of j.Q[0].ch) assert.doesNotMatch(x[0], /[{}@]|undefined/); const p = canal(jogo({ age: 13, g, seed: s })); assert.equal(p.tw.ativo, true); assert.ok(p.social.ativo && p.social.redes.twitch >= 0); }
  const j = jogo({ age: 13 }), h = (canal(j), j.folha('c', 'tw')); assert.match(h, /Minecraft/); assert.doesNotMatch(h, /GTA V|Mortal Kombat|Outlast/, 'classificação indicativa');
  assert.match(j.folha('s'), /Twitch/); assert.match(j.folha('c', 'tw'), /Afiliação/);
});

test('twitch: live dá público, dinheiro e habilidade; hype importa', () => {
  const med = (perf, hype) => { let s = 0; for (let i = 1; i < 12; i++) { const j = jogo({ seed: i * 9 }), p = canal(j, 20000, { afi: 2020, media: 300 }); s += j.twFecha('minecraft', perf, hype).pico; assert.ok(p.tw.hab.minecraft > 0 && p.tw.subs > 0); } return s; };
  assert.ok(med(1, 1) > med(0, .1) * 1.5);
  const j = jogo({ m: 1000 }), p = canal(j, 45); p.tw.media = 5; for (let i = 0; i < 4; i++) j.twFecha('lol', .8, .8); assert.ok(p.tw.afi, 'virou afiliado');
  j.fechar(); assert.equal(j.executarTwitch('tw:jogo:elden'), true); assert.ok(p.tw.jog.elden); assert.equal(j.executarTwitch('tw:auto'), true); assert.equal(p.tw.a.n, 1); j.fechar();
  for (let i = 0; i < 30; i++) { p.tw.cans = 0; j.twRodar('lol', true); j.fechar(); } assert.equal(p.tw.a.n, 10); assert.match(j.twBloq(), /Limite/);
});

test('twitch: carreira longa cresce sem explodir', () => {
  for (const [rot, min, max] of [['leve', 1500, 4e6], ['diaria', 6000, 12e6]]) {
    const j = jogo({ seed: 12, age: 18, m: 60000 }), p = canal(j); p.tw.rot = rot; Object.assign(p.tw.set, { pc: 1, cam: 1, mic: 1, net: 1, sala: 1 }); const linha = [];
    for (let a = 0; a < 12; a++) { p.age++; j.anoRedes(); j.fechar(); j.anoTwitch(); j.fechar(); for (let i = 0; i < 6; i++) { p.tw.cans = Math.min(p.tw.cans, 50); j.twFecha('minecraft', .7, .6); } linha.push(p.social.redes.twitch + '/' + p.tw.media + '/' + Math.round(p.tw.ganho)); }
    assert.ok(p.social.redes.twitch > min && p.social.redes.twitch < max, rot + ': ' + linha.join('  ')); if (process.env.VER) console.log(rot, linha.join('  '));
  }
});

test('twitch: três advertências suspendem, campeonato e situações rodam até o fim', () => {
  const j = jogo(), p = canal(j, 30000, { afi: 2020, par: 2021, media: 900 }); for (let i = 0; i < 3; i++) j.twStrike(); assert.match(j.twBloq(), /suspenso/); p.tw.ban = 0;
  p.tw.hab.cs2 = 70; assert.equal(j.twTorneio('cs2', 2), true); assert.ok(roda(j).every(t => t.startsWith('Twitch · '))); assert.equal(j.twTorneio('cs2', 0), false);
  for (const e of j.TWEV) for (const [, f] of j.bcOps(e[3], j.twOps())) { const r = f(); assert.doesNotMatch(r[0], /undefined|NaN|@/, e[0]); if (p.tw.ban) p.tw.ban = 0; }
  assert.ok(p.social.redes.twitch >= 0 && Number.isFinite(p.social.redes.twitch));
  for (const a of ['live', 'setup', 'comp', 'canal']) { j.aba(a); assert.doesNotMatch(j.folha('c', 'tw'), /undefined|NaN/, a); }
  assert.equal(j.occ(), 'Streamer'); assert.equal(j.infoEvento('Twitch · 🎮 Final', '').tag, 'Twitch');
});

test('copas: cansaço não trava o botão, e todo botão liberado responde', () => {
  for (const cans of [0, 80, 100]) for (const ban of [0, 1]) { const j = jogo({ m: 50000 }), p = canal(j, 30000); p.tw.hab.cs2 = 95; p.tw.cans = cans; if (ban) { for (let i = 0; i < 3; i++) j.twStrike(); j.fechar(); }
    for (let n = 0; n < 4; n++) { p.tw.torn = 0; j.fechar(); assert.equal(j.twTorneio('cs2', n), !ban, `cansaço ${cans}, copa ${n}`); if (!ban) roda(j); } j.fechar(); p.tw.torn = 0;
    j.aba('comp'); const h = j.folha('c', 'tw'), b = [...h.matchAll(/<button class="act" data-k="tw:torn[^"]*" (disabled)?/g)]; assert.equal(b.length, 4); assert.ok(b.every(x => !!x[1] === !!ban)); if (ban) assert.match(h, /suspenso/); else if (cans > 75) assert.match(h, /chance menor/); }
});

test('vidas com canal ligado passam os anos sem travar', () => {
  for (let s = 1; s <= 3; s++) { const j = jogo({ seed: s * 401, age: 16 }); canal(j, 500); j.personagem().tw.rot = 'diaria'; for (let a = 0; a < 8 && j.personagem()?.vivo; a++) { j.fechar(); j.ageUp(); let k = 0; while (j.Q.length && j.personagem()?.vivo && k++ < 200) { const q = j.Q.shift(); if (/^Twitch ·/.test(q.t)) assert.doesNotMatch(q.x + q.ch.map(c => c[0]).join(' '), /undefined|NaN|@/); if (q.ch?.length) (livres(q)[0] || q.ch[0])[1](); } } }
});
