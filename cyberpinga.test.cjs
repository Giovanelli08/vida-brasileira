const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, ano = 2170, m = 5000000, seed = 99, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(script.replace('\nbuildStart();', '\nglobalThis.api={ev:c=>eval(c),P:()=>P,Q};'), ctx);
  const j = ctx.api;
  j.ctx = ctx;
  j.carregar = p => { ctx.dados = p; j.ev('P=migrate(globalThis.dados)'); };
  ctx.globalThis = ctx;
  j.ev('0');
  ctx.dados = {
    versao: 2, age, ano0: ano - age, vivo: true, nome: 'Teste Souza', g: 'F', cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 70, sau: 95, int: 60, apa: 60 }, m, caixaCent: m * 100, pais: [], fil: [], bens: {}, div: [], flags: { pres18: 1 }, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...extra
  };
  j.ev('P=migrate(globalThis.dados);if(emCy())chegarCy("viveu")');
  j.limpa = () => { j.Q.length = 0; j.ev('open=false'); };
  j.limpa();
  // libera de novo o que só vale uma vez por ano
  j.virar = () => { j.limpa(); const p = j.P(); p.used = []; p.tempo.hoje = []; p.tempo.contagem = {}; p.tempo.usos = {}; };
  j.faz = k => { j.limpa(); return j.ev(`executarAcao(${JSON.stringify('cy:' + k)})`); };
  j.livres = q => q.ch.filter(c => !(typeof c[2] === 'function' ? c[2]() : c[2]));
  j.responde = (i = 0) => { const q = j.Q.shift(), L = j.livres(q); return L[Math.min(i, L.length - 1)][1](); };
  j.escoa = (esc = () => 0, max = 60) => { let n = 0; while (j.Q.length && j.P().vivo && n++ < max) { const q = j.Q.shift(), L = j.livres(q); assert.ok(L.length, q.t); limpoBase(q.t + q.x + q.ch.map(c => c[0]).join('|')); const r = L[esc(L) % L.length][1](); if (Array.isArray(r)) limpoBase(r[0]); } assert.ok(n < max, 'fila sem fim'); };
  return j;
}
const RUIM = /undefined|NaN|@|\{\w+\}|\[object|\bnull\b/;
const limpo = t => assert.doesNotMatch(String(t), RUIM);
// nas perguntas do jogo base o @ vira a letra do gênero só na hora de mostrar
const limpoBase = t => limpo(String(t).replace(/@/g, 'a'));

test('ano de início: a criação oferece 2026, futuros, 2167 e o acidente, e o ano escolhido vale', () => {
  assert.match(html, /id="qano"/); assert.match(html, /id="qanon"/);
  const j = jogo();
  assert.deepEqual([...j.ev('CY_INICIOS.map(x=>x[0])')], ['2026', '2060', '2100', '2167', 'coma']);
  for (const [v, r] of [['2167', 2167], ['', 2026], ['abc', 2026], ['1500', 2026], ['9999', 2300], ['2099', 2099], ['coma', 2026]]) { j.ev(`C.ini=${JSON.stringify(v)}`); assert.equal(j.ev('cyAnoInicio()'), r, v); }
  j.ev("C.ini='2167';born()");
  const p = j.P(); assert.equal(p.age, 0); assert.equal(j.ev('year()'), 2167); assert.equal(p.cy.on, 1); assert.equal(p.cy.via, 'nasceu'); assert.match(p.log[0].l[0][0], /em 2167/);
  j.ev("C.ini='';born()"); assert.equal(j.ev('year()'), 2026); assert.equal(j.ev('emCy()'), false); assert.equal(j.P().ano0, undefined, 'vida comum continua igual');
});

test('começar pelo acidente: coma aos 22, gelo e despertar em 2167 com a mesma idade', () => {
  const j = jogo(); j.limpa(); j.ev("C.ini='coma';born()");
  assert.equal(j.P().age, 22); assert.equal(j.ev('year()'), 2026); assert.match(j.Q[0].t, /^Aos 22 anos/);
  const nome = j.P().nome; let n = 0; while (!j.ev('emCy()') && n++ < 6) j.responde(0);
  const p = j.P(); assert.equal(j.ev('year()'), 2167); assert.equal(p.age, 22); assert.equal(p.nome, nome); assert.equal(p.cy.on, 1); assert.equal(p.cy.via, 'gelo');
  assert.ok(p.pais.every(x => !x.vivo && x.falecidoEm <= 2147)); assert.equal(p.cy.divida, 180000);
  assert.equal(j.ev('anoNasc(P)'), 2004); assert.equal(j.ev('anoDaIdade(5)'), 2009); assert.equal(j.ev('anoDaIdade(30)'), 2175);
  assert.deepEqual([...p.log.map(y => y.y)], [2026, 2167]); j.escoa(); assert.ok(j.P().vivo);
});

test('o despertar: a resposta dada à enfermeira conta, pular não muda nada, e o quarto é desenhado inteiro', () => {
  const vida = ds => { const j = jogo({ ano: 2050, age: 40 }); j.ev(`cyAcordar(.5,2167,${JSON.stringify(ds)})`); return j; };
  const nada = vida({ viu: false, ef: null }), sau = vida({ viu: true, ef: { sau: 3 } }), fel = vida({ viu: true, ef: { fel: 6 } }), lab = vida({ viu: true, ef: { labia: 3 } });
  assert.equal(sau.P().s.sau, nada.P().s.sau + 3); assert.equal(fel.P().s.fel, nada.P().s.fel + 6); assert.ok(lab.P().cy.hab.labia > nada.P().cy.hab.labia);
  assert.match(nada.Q[0].x, /Pela janela/); assert.match(sau.Q[0].x, /Dalva/);
  const svg = nada.ev('cyQuartoSvg(2167)'); limpo(svg); assert.match(svg, /CYBERPINGA/); assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length);
});

test('acidente no meio da vida: pode lutar ou aceitar o gelo, e o gelo deixa a época para trás', () => {
  const j = jogo({ ano: 2050, age: 40, extra: { job: null, fil: [{ id: 'f1', n: 'Bia Souza', g: 'F', a: 12, vivo: true }], educacao: [{ curso: 'Direito', ano: 2035 }] } });
  assert.equal(j.ev('cyPodeAcidente()'), true); j.ev('cyAcidente()'); j.responde(0);
  assert.match(j.Q[0].ch[0][0], /Lutar/); assert.match(j.Q[0].ch[1][0], /gelo/); j.responde(1);
  const p = j.P(); assert.equal(j.ev('year()'), 2167); assert.equal(p.age, 40); assert.equal(p.fil.length, 0); assert.equal(p.educacao[0].curso, 'Direito'); assert.deepEqual([...p.cy.passado.fil], ['Bia']);
  assert.ok(p.log.at(-1).l.some(l => /Bia/.test(l[0])));
  assert.equal(jogo({ ano: 2050, age: 12 }).ev('cyPodeAcidente()'), false, 'nunca com menor de idade'); assert.equal(jogo().ev('cyPodeAcidente()'), false);
});

test('antes de 2167 nada muda; depois, o mundo chega uma vez, com HUD e medidor', () => {
  const a = jogo({ ano: 2166 }); assert.equal(a.ev('emCy()'), false); assert.equal(a.faz('bar'), false); assert.equal(a.ev('cyBarra()'), '');
  const j = jogo({ ano: 2167 }); assert.equal(j.ev('estadoHudAtual().id'), 'cyber2167'); assert.match(j.ev('cyBarra()'), /Ciberpsicose/); assert.equal(j.ev('chegarCy("viveu")'), false);
  j.ev("P.nuc={...novoNuc(),ativo:true}"); assert.equal(j.ev('emCy()'), false, 'no mundo devastado não existe Cyberpinga');
});

test('save antigo com o mundo de 2130 abre sem quebrar', () => {
  const j = jogo({ ano: 2168, extra: { neo: { chegou: true, implantes: { braco: 1 } } } });
  assert.equal(j.P().neo, undefined); assert.equal(j.P().cy.on, 1); limpo(j.ev('renderCy()'));
});

test('medidor de ciberpsicose: sobe com cromo, tem piso, baixa com terapia e estoura em crise', () => {
  const j = jogo(), c = j.P().cy;
  j.ev("cyPoe('sandalia',1);cyPoe('rojao',1);cyPoe('tatu',1);cyPoe('segundo',1)"); assert.ok(c.psi > 40, String(c.psi)); assert.equal(j.ev('cyEstagio().length'), 3);
  const alto = c.psi; assert.equal(j.faz('terapia'), true); assert.ok(c.psi < alto); for (let i = 0; i < 12; i++) { j.virar(); j.faz('terapia'); } assert.equal(Math.round(c.psi), j.ev('cyPiso()'), 'terapia não apaga o peso do metal');
  j.virar(); assert.equal(j.faz('tira:sandalia'), true); assert.ok(j.ev('cyPiso()') < c.psi + 1);
  j.ev('P.cy.rem=0;P.cy.psi=50;cyPsi(10)'); assert.equal(c.psi, 60); j.ev('P.cy.rem=year();P.cy.psi=50;cyPsi(10)'); assert.equal(c.psi, 56, 'Calmacromo');
  j.limpa(); c.psi = 96; c.imp = { sandalia: 1, rojao: 1, tatu: 1, porcela: 1, segundo: 1 }; j.ev('anoCy()'); assert.ok([...j.Q].some(q => /CIBERPSICOSE/.test(q.t)));
  j.escoa(); assert.ok(!j.P().vivo || c.psi < 90, 'a crise sempre tem saída');
});

test('implantes respeitam espaço no corpo, dinheiro e idade', () => {
  const j = jogo(); assert.equal(j.faz('imp:deque'), true); j.responde(0); assert.equal(j.P().cy.imp.deque, 1);
  j.virar(); assert.equal(j.faz('imp:sandalia'), false, 'um sistema por pessoa'); assert.equal(j.faz('sobe:deque'), true); assert.equal(j.P().cy.imp.deque, 2);
  assert.ok(j.ev("cyB('rede')") >= 30); assert.equal(jogo({ m: 100 }).faz('imp:deque'), false);
  assert.ok(j.ev('CY_IMP.length') >= 24); assert.ok(j.ev('CY_ARMAS.length+CY_ICON.length') >= 24);
  for (const l of ['CY_IMP', 'CY_ARMAS.concat(CY_ICON)', 'CY_VEI', 'CY_GANGUES', 'CY_FIRMAS']) assert.equal(new Set(j.ev(l + '.map(x=>x.k)')).size, j.ev(l + '.length'), l);
});

test('menor de idade: só cidade, memórias, bar sem álcool e estudo; crime, implante, arma e gangue são 18+', () => {
  const j = jogo({ age: 15 }), pode = [];
  const ks = j.ev(`['bar','danca:mar','treino:rede','treino:tec','treino:labia','treino:forca','treino:sombra','imp:deque','arma:trezoitao','vei:cg','oficio:merce','firma:ze','gang:zap','funda','contrato:0','racha:0','arena','inv:bar','muro','hist','terapia','mudar:liber','samu']`);
  for (const k of ks) { j.virar(); if (j.faz(k)) pode.push(k); }
  assert.deepEqual(pode, ['bar', 'danca:mar', 'treino:rede', 'treino:tec', 'treino:labia']);
  for (const e of j.ev('CY_EV_KID')) assert.ok(!/arma|matar|bebida|cerveja/i.test(e[3] + JSON.stringify(e[4])), e[0]);
});

test('todos os eventos têm texto inteiro e todo efeito roda', () => {
  const j = jogo(); let n = 0;
  j.ev("P.cy.salto={idade:20,de:2026,para:2167};P.cy.passado={par:'',fil:[],job:''}");
  j.ev("P.cy.firma={k:'ze',cargo:5,es:0,ci:50,desde:2167};P.cy.gg={n:'Os Netos do Néon',cor:'#fff',emb:'💀',filo:'rua',mem:9,leal:60,arm:1,trn:1,sede:1,caixa:90000,desde:2167,br:[],vit:0}");
  j.ev("globalThis.guarda=JSON.stringify(P)");
  const pega = "[...CY_EV_KID,...CY_EV,...CY_EV_GG,...CY_EV_FI,...CY_EV_PR,...CY_EV_PSI.map(x=>[x[0],()=>1,...x.slice(2)]),...Object.entries(CY_EV_OF).flatMap(([k,l])=>l.map(([t,x,o],i)=>[k+i,()=>1,t,x,o])),...CY_VIRADA.map((x,i)=>['v'+i,()=>1,...x]),...CY_MURO.map((x,i)=>['m'+i,()=>1,...x])]";
  const L = j.ev(pega + '.length'); assert.ok(L >= 85, String(L)); assert.equal(new Set(j.ev(pega + '.map(x=>x[0])')).size, L);
  for (let e = 0; e < L; e++) for (let o = 0, q = 1; o < q; o++) {
    j.ev('P=migrate(JSON.parse(globalThis.guarda));Q.length=0;open=false'); j.ev(`cyEvento((${pega})[${e}])`);
    const x = j.Q.shift(); q = x.ch.length; assert.ok(q >= 2, x.t); limpo(x.t + x.x); const r = x.ch[o][1](); assert.ok(Array.isArray(r) && r[0].length > 5, x.t + ' ' + o); limpo(r[0]); limpo(JSON.stringify(j.P().cy).replace(/null/g, '')); n++;
  }
  assert.ok(n > 200, String(n));
});

test('contratos: quatro por ano, sem repetir, e cada jeito termina em resultado', () => {
  const j = jogo(), c = j.P().cy; c.fama = 80; c.hab = { forca: 90, sombra: 90, rede: 90, labia: 90, tec: 90 };
  const o = j.ev('cyOfertas()'); assert.equal(o.length, 4); assert.equal(new Set(o.map(x => x.t)).size, 4); assert.equal(j.ev('cyOfertas()'), o);
  for (let k = 0; k < 24 && j.P().vivo; k++) { j.virar(); c.of4 = null; j.P().s.sau = 95; c.psi = 5; assert.equal(j.faz('contrato:' + k % 4), true); const q = j.Q[0]; limpo(q.x); j.responde(k % 3); j.escoa(() => k); }
  assert.ok(c.feitos > 12, String(c.feitos)); assert.ok(c.fama > 60);
});

test('fundar gangue: funda, recruta, arma, toma território, vira ano e passa a lembrança para o filho', () => {
  const j = jogo({ extra: { fil: [{ id: 'f9', n: 'Caio Souza', g: 'M', a: 20, vivo: true }] } }), c = j.P().cy;
  assert.equal(j.faz('funda'), false, 'exige fama'); c.fama = 60; assert.equal(j.faz('funda'), true); assert.equal(j.Q[0].ch.length, 4); j.responde(0);
  const g = c.gg; assert.ok(g); assert.equal(c.mapa[c.bairro], 'voce'); g.caixa = 900000;
  for (const k of ['rec', 'garm', 'gtrn', 'sede', 'festa', 'corre', 'poe', 'saca']) { j.virar(); assert.equal(j.faz(k), true, k); j.escoa(); }
  c.hab.forca = 100; g.arm = g.trn = g.sede = 5; g.mem = 60; g.leal = 100; g.caixa = 9e6; let n = 0;
  while (j.ev('cyTerr()') < 7 && n++ < 80 && j.P().vivo) { j.P().s.sau = 95; c.psi = 0; g.mem = 60; j.virar(); const b = j.ev("CY_BAIRROS.find(b=>P.cy.mapa[b.k]!=='voce').k"); assert.equal(j.faz('toma:' + b), true); j.responde(n % 2); j.escoa(); }
  assert.equal(j.ev('cyTerr()'), 7); assert.ok(c.marcos.some(m => /inteira/.test(m[1]))); j.virar(); j.ev('cyAnoGG()'); j.escoa();
  limpo(j.ev("cyAba='ruas';renderCy()")); j.ev("die('causas naturais')"); j.limpa(); j.ev("assumirFilho('f9')");
  const h = j.P().cy; assert.equal(h.on, 1); assert.equal(h.gg, null); assert.equal(h.legado.gg, g.n); assert.ok(!Object.values(h.mapa).includes('voce')); assert.equal(h.psi, 0);
});

test('gangue da cidade, firma e ofício têm progressão até o topo', () => {
  const j = jogo({ seed: 5 }), c = j.P().cy; c.hab = { forca: 95, sombra: 95, rede: 95, labia: 95, tec: 95 };
  assert.equal(j.faz('gang:estrombo'), true); for (let i = 0; i < 60 && c.ggc.cargo < 4; i++) { j.virar(); j.P().s.sau = 95; c.calor = 0; j.faz('gmis'); } assert.equal(c.ggc.cargo, 4);
  j.virar(); j.faz('gsai'); j.virar(); assert.equal(j.faz('oficio:corre'), true); for (let i = 0; i < 40; i++) j.ev('cyAnoOficio()'); assert.equal(c.of.nv, 4);
  j.virar(); assert.equal(j.faz('firma:vigia'), true); assert.match(j.ev('occ()'), /Estagiária na NetVigia/); for (let i = 0; i < 80 && c.firma.cargo < 4; i++) { c.firma.es = 6; j.ev('cyAnoFirma()'); } assert.equal(c.firma.cargo, 4);
  for (let i = 0; i < 60 && c.firma.cargo < 5; i++) { c.firma.cargo = 4; j.virar(); j.faz('golpe'); } assert.equal(c.firma.cargo, 5); limpo(j.ev("cyAba='trabalho';renderCy()"));
});

test('A Gaveta 52: oito capítulos, cinco finais, e a família continua de onde parou', () => {
  const finais = new Set();
  for (let f = 0; f < 5; f++) {
    const j = jogo({ seed: 40 + f, extra: { fil: [{ id: 'f9', n: 'Caio Souza', g: 'M', a: 25, vivo: true }] } }); let c = j.P().cy;
    for (let i = 0; i < 8; i++) {
      c = j.P().cy; c.fama = 90; c.hist.ano = 0; c.hab = { forca: 99, sombra: 99, rede: 99, labia: 99, tec: 99 }; j.P().s.sau = 98; j.virar();
      assert.equal(j.faz('hist'), true, 'cap ' + i); limpo(j.Q[0].x); assert.equal(j.faz('hist'), false); j.virar(); j.faz('hist'); j.responde(i === 7 ? f : 0); j.limpa(); assert.equal(c.hist.cap, i + 1);
      if (i === 3) { j.ev("die('causas naturais')"); j.limpa(); j.ev("assumirFilho('f9')"); j.limpa(); assert.equal(j.P().cy.hist.cap, 4); j.ev('M(9e5)'); }
    }
    finais.add(j.P().cy.hist.fim); limpo(j.ev("cyAba='historia';renderCy()"));
  }
  assert.equal(finais.size, 5);
});

test('invasão: o mapa da rede sempre tem caminho até o cofre', () => {
  const j = jogo();
  for (let i = 0; i < 300; i++) { const m = j.ev(`cyMapaRede(${i % 95})`), v = new Set([30]), f = [30]; while (f.length) for (const b of j.ev(`cyViz(${f.shift()})`)) if (m[b] !== 1 && !v.has(b)) { v.add(b); f.push(b); } assert.ok(v.has(5)); assert.ok(m.filter(x => x === 2).length >= 2); }
});

test('todas as abas abrem em qualquer idade, e o menu não solta texto quebrado', () => {
  for (const age of [0, 8, 14, 18, 40, 90]) { const j = jogo({ age }); for (const [a] of j.ev('CY_ABAS')) limpo(j.ev(`cyAba='${a}';renderCy()`)); }
});

test('vidas inteiras em 2167: o ano sempre vira, sem número quebrado', () => {
  for (let s = 0; s < 6; s++) {
    const j = jogo({ age: s % 2 ? 0 : 18, seed: 700 + s * 31, m: 60000, extra: { ed: s % 2 ? 0 : 2, pais: s % 2 ? [{ n: 'Ana Souza', g: 'F', a: 30, rel: 70, vivo: true }, { n: 'Rui Souza', g: 'M', a: 31, rel: 70, vivo: true }] : [] } });
    let n = 0; const p = j.P();
    while (p.vivo && p.age < 85 && n++ < 90) {
      const a = p.age; p.episodio = null; j.limpa(); const ks = [...j.ev("CY_ABAS.map(a=>{cyAba=a[0];return renderCy()}).join('')").matchAll(/data-k="(cy:[^"]+)" >/g)].map(m => m[1]).filter(k => !/aba|calmo|desfaz|largaof|:sai|gsai/.test(k));
      for (let i = 0; i < 3 && ks.length && p.vivo; i++) { j.limpa(); j.ev(`executarAcao(${JSON.stringify(ks[(n * 7 + i * 13 + s) % ks.length])})`); j.escoa(L => n + i + s); }
      if (!p.vivo) break; j.limpa(); j.ev('ageUp()'); j.escoa(L => n + s); assert.ok(!p.vivo || p.age === a + 1, 'preso em ' + a);
      limpo(JSON.stringify(p.cy).replace(/null/g, '')); assert.ok(p.cy.psi >= 0 && p.cy.psi <= 100); assert.ok(Number.isFinite(p.caixaCent));
    }
    assert.ok(p.age > 18 || !p.vivo);
  }
});
