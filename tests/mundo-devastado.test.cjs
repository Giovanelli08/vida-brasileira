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
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,occ,infoEvento,CENA,person,prepararNPC,momentoIntimo,papelPreferido,explicarMorte,
      novoNuc,novoClima,novoFuturo,noErmo,nkConvite,anoTensao,nkTensao,nkBombas,nkEscolha,nkInicia,nkSair,nkExp,nkPasso,nkAutoExp,nkFimExp,nkExplorar,nkArc,nkFunda,nkAnoCidade,nkOps,nkMorre,nkGente,anoNk,executarNk,renderNk,NK_LUG,NK_INI,NK_ARC,NK_CEV,NK_ABR,NK_ERM,NK_COMP,NK_FAC,NK_OBRA,NK_LEI,NK_SITIO,CLIMA_MEDIDAS,ACOES_POL,climaS,anoClima,climaCrise,FUT_DESTINOS,anoFuturo,futMaquina,futEntrar,futComeca,futVolta,emFuturo,assumirFilho,npcFamilia,render,localExibido,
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

const clona = o => JSON.parse(JSON.stringify(o)), sem = i => Math.imul(i + 1, 2654435761) >>> 0;
const noMundo = (o = {}, fase = 'ermo', origem = 'nuclear') => { const j = jogo(o), n = j.personagem().nuc; n.origem = origem; j.nkInicia(fase, 0, 5); j.fechar(); return j; };

test('só gente rica ou influente entra no abrigo', () => {
  const pobre = jogo({ m: 3000 }); assert.equal(pobre.nkConvite(), ''); pobre.nkBombas(); let q = pobre.Q.shift();
  assert.ok(!q.ch.some(c => /^Entrar no abrigo/.test(c[0]))); assert.match(q.x, /rico ou influente/);
  for (let i = 0; i < 30; i++) { const j = jogo({ m: 3000, seed: sem(i) }); j.nkBombas(); j.Q.shift().ch.at(-1)[1](); const p = j.personagem(); assert.ok(!p.vivo || p.nuc.fase === 'ermo', 'à força ninguém entra'); }
  const rico = jogo({ m: 8e6 }); assert.match(rico.nkConvite(), /fortuna/);
  const pres = jogo(); pres.personagem().pol.cargo = { k: 'presidente' }; assert.match(pres.nkConvite(), /cargo/);
  const filha = jogo({ age: 9, extra: { cls: 3 } }); assert.match(filha.nkConvite(), /família/);
  rico.nkBombas(); q = rico.Q.shift(); assert.match(q.ch[0][0], /^Entrar no abrigo/); q.ch[0][1](); const p = rico.personagem(); assert.equal(p.nuc.fase, 'abrigo'); assert.equal(p.m, 0, 'o dinheiro perdeu o valor'); assert.equal(rico.noErmo(), true);
  assert.match(rico.occ(), /Abrigo/); assert.doesNotMatch(rico.folha('c'), RUIM);
});

test('a guerra é rara, avisa antes e pode ser evitada', () => {
  let guerra = 0, paz = 0, nada = 0; for (let i = 0; i < 300; i++) { const j = jogo({ seed: sem(i), age: 10 }), p = j.personagem(); let f = 0; for (let a = 0; a < 70 && !f; a++) { p.age++; j.fechar(); const t = p.nuc.tens; if (j.anoTensao()) f = 1; else if (t && !p.nuc.tens) f = 2; } f === 1 ? guerra++ : f === 2 ? paz++ : nada++; }
  assert.ok(nada > 200 && guerra > 5 && paz > 3, JSON.stringify({ guerra, paz, nada }));
  const j = jogo({ m: 3e6 }); j.nkTensao(); const q = j.Q.shift(); assert.ok(q.ch.some(c => /Comprar uma vaga/.test(c[0]))); q.ch.find(c => /Comprar uma vaga/.test(c[0]))[1](); assert.match(j.nkConvite(), /comprou/);
});

test('todas as situações, histórias e escolhas funcionam nas duas origens', () => {
  let n = 0; for (const origem of ['nuclear', 'clima']) for (const g of ['M', 'F']) {
    const j = noMundo({ g }, 'ermo', origem); j.nkFunda(1); roda(j); const base = clona(j.personagem());
    const L = [...j.NK_ABR.map(e => [e[0], e[2], e[3]]), ...j.NK_ERM.map(e => [e[0], e[2], e[3]]), ...j.NK_CEV.map(e => [e[0], e[2], e[3]]), ...j.NK_ARC.flatMap(a => a.caps.map((c, i) => [a.id + i, c[0], c[1]]))];
    assert.ok(L.length >= 60); for (const [id, x, ops] of L) for (let i = 0; i < ops.length; i++) for (let s = 0; s < 3; s++) {
      j.carregar({ ...clona(base), rng21: sem(s * 31 + i), seed: sem(s + i * 7) }); const p = j.personagem(); p.nuc.abr = { n: 'Abrigo Ipê-Roxo', agua: 50, seg: 0 }; const [l, f] = j.nkOps(ops)[i]; assert.doesNotMatch(l, /@|\{|undefined/, id); const r = f(); n++;
      if (p.vivo) { assert.ok(r[0].length > 8, id); assert.doesNotMatch(String(r[0]), /@|\{|undefined|NaN/, id); } else { assert.match(l, /risco de morte/, id); assert.match(p.morte.causa, /mundo devastado/); } j.fechar();
    }
    if (origem === 'clima') assert.doesNotMatch(j.renderNk('a'), /[Rr]adiação/);
  } assert.ok(n > 1500);
});

test('histórias avançam um capítulo por ano até um final', () => {
  const finais = new Set(); for (let v = 0; v < 3; v++) for (const a of noMundo().NK_ARC) {
    const j = noMundo({ seed: sem(v * 9 + 3) }), p = j.personagem(); p.nuc.latas = 300; for (let c = 0; c < a.caps.length; c++) { p.s.sau = 95; j.fechar(); assert.equal(j.executarNk('nk:arc:' + a.id), true, a.id + c); const q = j.Q.shift(); assert.match(q.t, new RegExp(`\\(${c + 1} de ${a.caps.length}\\)`)); q.ch[Math.min(v, q.ch.length - 1)][1](); if (!p.vivo) break; roda(j); assert.equal(j.executarNk('nk:arc:' + a.id), false, 'um por ano'); p.age++; }
    if (p.vivo) { assert.ok(p.nuc.fins.length, a.id); p.nuc.fins.forEach(f => finais.add(f)); if (a.id === 'cidade') assert.equal(p.nuc.fase, 'cidade'); assert.equal(j.executarNk('nk:arc:' + a.id), false); }
  } assert.ok(finais.size >= 15, [...finais].join(', '));
});

test('exploração: ir mais fundo rende mais e arrisca mais; armas ajudam', () => {
  const media = (arma, k) => { let la = 0, m = 0; for (let i = 0; i < 80; i++) { const j = noMundo({ seed: sem(i) }), p = j.personagem(); p.s.sau = 95; p.nuc.arma = arma; p.nuc.mun = arma ? 20 : 0; const X = j.nkAutoExp(k); if (X.fim === 'morte') m++; else la += X.g.la; } return { la: la / 80, m }; };
  const facil = media(0, 'mercado'), dura = media(0, 'angra'), forte = media(4, 'angra'); if (process.env.VER) console.log({ facil, dura, forte });
  assert.ok(facil.m <= 3 && facil.la > 6); assert.ok(forte.la > facil.la && forte.m <= dura.m);
  const j = noMundo(), p = j.personagem(), X = j.nkExp('angra'); for (let i = 0; i < 4; i++) { X.enc = null; j.nkPasso(X, 'desce', () => .99); } assert.equal(X.achado, true); X.fim = 'saiu'; j.nkFimExp(X); assert.equal(p.nuc.pecas, 1); assert.ok(p.nuc.latas >= 70);
  for (const L of Object.values(j.NK_LUG)) for (const e of L.E) assert.ok(j.NK_INI[e], e);
});

test('a cidade nasce, cresce com bom governo, cai com mau governo e vira capital', () => {
  const vida = bom => { const j = noMundo({ seed: 99 }), p = j.personagem(); p.nuc.sitio = 'represa'; j.nkFunda(2); roda(j); const c = p.nuc.cid; let maior = 0; const traj = []; for (let a = 0; a < 30 && p.vivo; a++) { p.age = 30; p.ano0 = (p.ano0 ?? 2026) + 1; const age = k => { j.fechar(); j.executarNk(k); }; p.s.sau = 95; if (bom) { for (const k of ['mutirao', 'festa', 'guarda']) age('nk:cd:' + k); for (const k of ['silo', 'cisterna', 'horta', 'poco', 'feira', 'escola', 'enferm', 'solar', 'muro', 'teatro', 'radio', 'torre', 'gerador']) if (!c.ob[k]) age('nk:ob:' + k); } else { for (const k of ['porta', 'racao', 'velho', 'arte']) c.lei[k] = 1; c.lei.voto = 1; } j.fechar(); j.nkAnoCidade(); roda(j); maior = Math.max(maior, c.pop); traj.push(c.pop); } if (process.env.VER) console.log(traj.join(" ")); return { j, p, c, maior }; };
  const A = vida(true), B = vida(false); if (process.env.VER) console.log(A.maior, B.maior, A.p.nuc.fins, B.c.gov);
  assert.ok(A.maior > 2500, 'cresceu até ' + A.maior); assert.ok(A.p.nuc.fins.includes('Nova República')); assert.ok(B.maior < A.maior / 3);
  B.c.gov = 'voce'; B.c.fel = 5; for (let i = 0; i < 8 && B.c.gov === 'voce'; i++) { B.c.fel = 5; B.j.fechar(); B.p.ano0 += 1; B.j.nkAnoCidade(); } assert.equal(B.c.gov, 'outro');
});

test('telas do mundo devastado sem texto quebrado, em todas as fases', () => {
  for (const origem of ['nuclear', 'clima']) for (const age of [5, 13, 30, 70]) for (const fase of ['abrigo', 'ermo', 'cidade']) {
    const j = noMundo({ age }, fase === 'abrigo' ? 'abrigo' : 'ermo', origem), p = j.personagem(); if (fase === 'cidade') { j.nkFunda(1); roda(j); } for (const c of Object.keys(j.NK_COMP).slice(0, 4)) j.nkGente(c); p.nuc.pecas = 4; p.nuc.latas = 500;
    for (const a of ['a', 'c', 'r', 's', 'p']) assert.doesNotMatch(j.folha(a), RUIM, fase + a); assert.doesNotMatch(j.occ() + j.localExibido(), RUIM); j.render();
    const ks = [...new Set(['a', 'c', 'r', 'p'].flatMap(a => [...j.folha(a).matchAll(/data-k="(nk:[^"]+)"(?! disabled)/g)].map(m => m[1])))].filter(k => !/sair|maquina/.test(k)); for (const k of ks) { p.s.sau = 95; p.nuc.a = { y: 0, n: 0 }; p.nuc.latas = 500; j.fechar(); if (p.vivo) j.executarNk(k); } assert.ok(ks.length > 1);
  }
});

test('anos no ermo: dá para viver, e descuidar de água e comida mata', () => {
  const vive = cuida => { let t = 0; for (let i = 0; i < 25; i++) { const j = noMundo({ seed: sem(i), age: 22 }), p = j.personagem(); p.ano0 ??= 2026; p.nuc.y0 -= 1; let a = 0; for (; a < 20 && p.vivo; a++) { if (cuida) for (const k of ['agua', 'caca', 'agua', 'caca', 'descansa', p.nuc.mal > 30 ? 'trata' : 'exp:mercado', 'agua', 'descansa']) { j.fechar(); if (p.vivo) j.executarNk('nk:' + k); roda(j); } j.fechar(); if (!p.vivo) break; j.ageUp(); let k = 0; while (j.Q.length && p.vivo && k++ < 40) { const q = j.Q.shift(), L = livres(q).filter(c => !/risco de morte/.test(c[0])); (L[0] || q.ch[0])[1](); } } t += a; } return t / 25; };
  const bom = vive(true), mau = vive(false); if (process.env.VER) console.log({ bom, mau }); assert.ok(bom >= 13, 'cuidando: ' + bom); assert.ok(mau <= 8 && mau >= 2, 'descuidando: ' + mau);
});

test('cada morte do mundo devastado tem a sua cena', () => {
  const ks = Object.keys(jogo().CENA.R).filter(k => k.startsWith('erm')), vistas = new Set(); assert.ok(ks.length >= 15);
  const fonte = script.slice(script.indexOf('// ===== O fim do mundo (0.58)'), script.indexOf('// ===== Aquecimento global')), ds = new Set(['no clarão das bombas', 'no primeiro verão sem fim', 'na porta do abrigo', 'pelo calor extremo', 'por envenenamento de radiação', 'de sede', 'de fome', 'diante de um robô de segurança', 'nas mãos de saqueadores', 'no ataque de uma criatura', 'nas ruínas']);
  for (const m of fonte.matchAll(/mt:'([^']+)'|nkMorre\('([^']+)'\)|nkFere\([^'\n]{1,60}'([^']+)'\)/g)) ds.add(m[1] || m[2] || m[3]);
  for (const g of ['M', 'F']) for (const d of ds) { const j = noMundo({ g }), p = j.personagem(); if (/cidade/.test(d)) { j.nkFunda(1); roda(j); } j.nkMorre(d); const k = j.CENA.chave(p.morte.causa); assert.ok(k.startsWith('erm'), p.morte.causa + ' → ' + k); vistas.add(k); assert.doesNotMatch(p.morte.causa + p.morte.porque + j.CENA.epitafio(), RUIM);
    for (const pl of j.CENA.planos(k, p.morte.causa)) { const s = j.CENA.desenhar(pl); assert.ok(s.length > 400); assert.doesNotMatch(s, /undefined|NaN/, k); assert.doesNotMatch(pl.leg(p.morte.causa), RUIM); } }
  assert.deepEqual(ks.filter(k => !vistas.has(k)), []);
});

test('aquecimento global: só o Presidente provoca, dá para reverter e pode acabar com o mundo', () => {
  const j = jogo(), p = j.personagem(), M = j.ACOES_POL.filter(a => a.grp === 'Meio ambiente'); assert.equal(M.length, 12); assert.ok(!M[0].ok(p.pol)); p.pol.cargo = { k: 'presidente' }; assert.ok(M[0].ok(p.pol));
  for (const a of M) { const r = a.fx(); assert.doesNotMatch(r[0], RUIM); } assert.ok(p.clima.dano > 0);
  const corre = (dano, op) => { const j = jogo({ seed: 4, m: 5e6 }), p = j.personagem(); p.pol.cargo = { k: 'presidente' }; Object.assign(p.clima, { dano, pres: 1 }); let fim = 0; for (let a = 0; a < 60 && !fim; a++) { p.ano0 = (p.ano0 ?? 2026) + 1; j.fechar(); fim = j.anoClima() ? 1 : p.clima.nunca ? 2 : 0; if (!fim && j.Q.length) j.Q.shift().ch[op][1](); } return { j, p, fim }; };
  assert.equal(corre(30, 1).fim, 0, 'pouco dano não basta'); assert.equal(corre(60, 0).fim, 2, 'reverteu'); const x = corre(95, 1); assert.equal(x.fim, 1); const q = x.j.Q.shift(); assert.match(q.t, /último verão/); q.ch[0][1](); assert.equal(x.p.nuc.origem, 'clima'); assert.equal(x.j.noErmo(), true); assert.doesNotMatch(x.j.folha('a'), /[Rr]adiação/);
});

test('máquina do tempo: dá para entrar, e o futuro está preparado para o próximo update', () => {
  const j = jogo(), p = j.personagem(); assert.ok(j.FUT_DESTINOS.length >= 3 && j.FUT_DESTINOS.every(d => !d.pronto)); j.futMaquina('mundo'); const q = j.Q.shift(); assert.equal(q.ch.length, 4); q.ch[0][1](); assert.match(j.Q[0].t, /^Futuro ·/); assert.doesNotMatch(j.Q[0].x, RUIM); roda(j); assert.equal(p.futuro.chave, 1); assert.equal(j.emFuturo(), false, 'ainda não fica no futuro');
  const d = j.FUT_DESTINOS[1]; let veio = '', anos = 0; Object.assign(d, { pronto: true, entrar: x => { veio = x; }, ano: () => { anos++; } }); assert.equal(j.futComeca(d.id, 'ermo'), true); assert.equal(veio, 'ermo'); assert.equal(j.emFuturo(), true); j.anoFuturo(); assert.equal(anos, 1); assert.equal(j.futVolta('teste'), true); assert.equal(j.emFuturo(), false);
  const e = noMundo(); e.personagem().nuc.pecas = 4; assert.equal(e.executarNk('nk:maquina'), true); assert.match(e.Q[0].x, /quatro peças/i);
});

test('jogo salvo antigo ganha os estados novos, e a herança mantém o mundo como está', () => {
  const v = jogo(); assert.equal(v.personagem().nuc.ativo, false); assert.equal(v.personagem().clima.dano, 0); assert.equal(v.personagem().futuro.entrou, 0);
  const j = noMundo({ age: 40 }), p = j.personagem(), f = j.npcFamilia('F', 10, 'Filha', 'Bia Souza'); f.id = 'fx'; p.fil.push(f); j.nkFunda(1); roda(j); const nome = p.nuc.cid.n; j.nkMorre('de sede'); j.fechar(); j.assumirFilho('fx'); const n = j.personagem(); assert.equal(n.nome, 'Bia Souza'); assert.equal(n.nuc.ativo, true); assert.equal(n.nuc.cid.n, nome); assert.equal(n.nuc.cid.gov, 'outro'); assert.equal(n.sch, null);
  j.fechar(); for (let a = 0; a < 6; a++) { j.fechar(); if (j.personagem().vivo) j.ageUp(); } assert.equal(j.personagem().sch, null);
});
