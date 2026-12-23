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
      ASS_HIST,ASS_ORD,ASS_ANO,ASS_MAX,almasLer,almasGravar,almaGuarda,assDaAlma,assFant,assQtd,assNova,assPonto,assAberto,assExamina,assSusto,assComeca,assTermina,assAuto,assOpcoes,assSessao,assFins,assEscolhe,assBloqueio,assProxima,comprarCasarao,venderCasarao,casaValor,casaPreco,abrirCasarao,anoCasarao,PAT,assumirFilho,temCasaPropria,FILME_TIPOS,filmeFicha,filmeRoteiro,filmeGuarda,filLook,filFrase,die,novoNuc,novoClima,novoFuturo,noErmo,nkConvite,anoTensao,nkTensao,nkBombas,nkEscolha,nkInicia,nkSair,nkExp,nkPasso,nkAutoExp,nkFimExp,nkExplorar,nkArc,nkFunda,nkAnoCidade,nkOps,nkMorre,nkGente,anoNk,executarNk,renderNk,NK_LUG,NK_INI,NK_ARC,NK_CEV,NK_ABR,NK_ERM,NK_COMP,NK_FAC,NK_OBRA,NK_LEI,NK_SITIO,CLIMA_MEDIDAS,ACOES_POL,climaS,anoClima,climaCrise,FUT_DESTINOS,anoFuturo,futMaquina,futEntrar,futComeca,futVolta,emFuturo,assumirFilho,npcFamilia,render,localExibido,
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

const sem = i => Math.imul(i + 1, 2654435761) >>> 0;
const dono = (o = {}) => { const j = jogo({ age: 30, m: 900000, seed: 5, ...o }); if (o.id) j.personagem().casarao = { on: 0, fei: j.ASS_HIST.map(h => h.id).filter(i => i !== o.id) }; j.comprarCasarao(); return j; };
const resolve = j => { const c = j.personagem().casarao; for (const k of j.ASS_ORD) c.pi[k] = 2030; assert.equal(j.assSessao([true, true, true]), true); };

test('casarão: toda história tem seis pistas, três perguntas e texto inteiro', () => {
  const j = jogo({ age: 30 }); assert.equal(j.ASS_HIST.length, 6);
  for (const f of j.ASS_HIST) { assert.deepEqual(Object.keys(f.pi).join(), [...j.ASS_ORD].join()); assert.equal(f.pg.length, 3); for (const [q, o] of f.pg) { assert.match(q, /\?$/); assert.equal(new Set(o).size, 3); } for (const t of [f.boato, f.fala, f.livre, f.amigo, ...Object.values(f.pi)]) { assert.ok(t.length > 25, t); assert.doesNotMatch(t, RUIM); } assert.ok(f.age >= 18); }
  for (const k of j.ASS_ORD) { const s = j.CENA.quadroCasa(k); assert.doesNotMatch(s, /undefined|NaN/); assert.equal(j.CENA.CASA_PT[k].length, 5); for (const [x, y, n, t] of j.CENA.CASA_PT[k]) assert.ok(x > 40 && x < 340 && y > 60 && y < 370 && n && t); }
  for (const f of j.ASS_HIST) for (const [k, o] of [['vulto', { f }], ['sessao', { f }], ['sessao', { f, rosto: 1 }], ['farsa', { f }], ['fachada', {}]]) assert.doesNotMatch(j.CENA.quadroCasa(k, o), /undefined|NaN/);
});

test('casarão: compra só com idade, dinheiro e liberdade, e vira moradia', () => {
  assert.match(jogo({ age: 16, m: 900000 }).assBloqueio(), /18 anos/); assert.match(jogo({ age: 30, m: 10 }).assBloqueio(), /Saldo/);
  const j = jogo({ age: 30, m: 900000 }), p = j.personagem(), antes = p.m, v = j.casaPreco(); assert.ok(j.PAT().some(a => a.k === 'm21:casarao' && a.ok)); const r = j.comprarCasarao(); assert.match(r[0], /Você comprou o casarão/); assert.equal(Math.round(antes - p.m), v); assert.equal(j.temCasaPropria(), true); assert.equal(p.casaP, 0); assert.equal(j.comprarCasarao(), '');
  p.prisao.restantes = 3; assert.ok(j.assBloqueio());
});

test('casarão: três noites por ano, sótão com duas pistas e porão com quatro', () => {
  const j = dono(), c = j.personagem().casarao; assert.equal(j.assAberto('sotao'), false); c.pi.sala = c.pi.cozinha = 1; assert.equal(j.assAberto('sotao'), true); assert.equal(j.assAberto('porao'), false); c.pi.quarto = c.pi.banheiro = 1; assert.equal(j.assAberto('porao'), true);
  for (let i = 0; i < 3; i++) assert.ok(j.assComeca()); assert.equal(j.assComeca(), null); j.personagem().age++; assert.ok(j.assComeca());
});

test('casarão: a pista está num ponto só, a bateria acaba e a coragem também', () => {
  const j = dono(), X = j.assComeca(), i = j.assPonto('sala'); const e = j.assExamina(X, 'sala', (i + 1) % 5); assert.equal(e.t, 'nada'); assert.equal(j.assQtd(), 0); const p = j.assExamina(X, 'sala', i); assert.equal(p.t, 'pista'); assert.equal(p.x, j.assFant().pi.sala); assert.equal(j.assExamina(X, 'sala', i).t, 'nada');
  j.assExamina(X, 'cozinha', j.assPonto('cozinha')); j.assExamina(X, 'quarto', j.assPonto('quarto')); assert.equal(X.fim, 'manha'); assert.equal(j.assExamina(X, 'banheiro', 0), null);
  const Y = j.assComeca(); let n = 0; while (!Y.fim && n++ < 99) j.assExamina(Y, 'banheiro', (j.assPonto('banheiro') + 1) % 5); assert.equal(Y.fim, 'bateria');
  const Z = j.assNova(), a = Z.cor; j.assSusto(Z, true); const leve = a - Z.cor; j.assSusto(Z, false); assert.ok(a - Z.cor - leve > leve); n = 0; while (!Z.fim && n++ < 99) j.assSusto(Z, false); assert.equal(Z.fim, 'medo'); assert.match(j.assTermina(Z)[0], /chinelo/);
});

test('casarão: a sessão exige quatro pistas e três acertos, com uma tentativa por ano', () => {
  const j = dono(), p = j.personagem(), c = p.casarao; assert.equal(j.assSessao([true, true, true]), false); assert.ok(!c.sabe); for (const k of ['sala', 'cozinha', 'quarto', 'sotao']) c.pi[k] = 1;
  for (let i = 0; i < 3; i++) { const o = j.assOpcoes(i); assert.equal(o.length, 3); assert.equal(o.filter(x => x[1]).length, 1); assert.equal(o.find(x => x[1])[0], j.assFant().pg[i][1][0]); }
  assert.equal(j.assEscolhe('livre'), ''); assert.equal(j.assSessao([true, false, true]), false); assert.equal(j.assSessao([true, true, true]), false); p.age++; assert.equal(j.assSessao([true, true, true]), true);
});

test('casarão: cada final muda a casa, o valor e os anos seguintes', () => {
  const val = {};
  for (const h of ['carta', 'farsa']) for (const k of ['livre', 'amigo', 'tour', 'expulso']) { const j = dono({ id: h }), p = j.personagem(); assert.equal(p.casarao.id, h); resolve(j); const tem = j.assFins().some(x => x[0] === k), r = j.assEscolhe(k); if (!tem) { assert.equal(r, ''); continue; } assert.doesNotMatch(r[0], RUIM); assert.equal(j.assEscolhe('livre'), ''); val[k] = j.casaValor(); const m = p.m; for (let i = 0; i < 12; i++) { p.age++; j.anoCasarao(); } if (k === 'tour') assert.ok(p.m > m + 100000); else assert.equal(p.m, m); for (const y of p.log) for (const l of y.l) assert.doesNotMatch(l[0], RUIM); }
  assert.ok(val.livre > val.expulso && val.expulso > val.tour && val.tour > val.amigo);
});

test('casarão: vender paga uma vez, espera anos e a próxima casa tem outra história', () => {
  const j = dono(), p = j.personagem(), vistos = new Set(); p.m = 9e7; 
  for (let i = 0; i < 6; i++) { vistos.add(p.casarao.id); resolve(j); j.assEscolhe('livre'); const r = j.venderCasarao(); assert.match(r[0], /vendido por/); assert.equal(j.venderCasarao(), ''); assert.match(j.assBloqueio(), i < 5 ? /próximo casarão/ : /próximo|Não sobrou/); p.age += 6; if (p.m < 1e6) p.caixaCent = 9e9; if (i < 5) assert.ok(j.comprarCasarao()); }
  assert.equal(vistos.size, 6); assert.match(j.assBloqueio(), /Não sobrou/);
});

const AL = { n: 'Rita Carvalho', g: 'F', cor: 'Parda', L: { t: 1, h: 'longo', hc: '#1d1410', sh: '#0f8a4f', c: 'camiseta', hat: 'nenhum', acc: [] }, age: 71, nasc: 2026, morte: 2097, causa: 'infarto', job: 'Padeira', cid: 'Belém', am: 'Bia', m: [[2035, 'Apareceu um vira-lata caramelo no portão.'], [2053, 'Você abriu uma padaria e a fila dobrou a esquina.']] };
test('casarão: o fantasma pode ser um personagem seu, com o rosto, a causa e a história dele', () => {
  const j = jogo({ age: 30 }), f = j.assDaAlma(AL), t = Object.values(f.pi).join(' '); assert.match(t, /Rita/); assert.match(t, /infarto/); assert.match(t, /caramelo/); assert.match(t, /padaria/); assert.match(t, /Padeira/); assert.match(t, /ainda não chegou/); assert.doesNotMatch(t + f.fala + f.livre + f.amigo, RUIM); assert.deepEqual(f.L, AL.L);
  for (const [, o] of f.pg) assert.equal(new Set(o).size, 3); const v = j.assDaAlma({ ...AL, m: [], am: '', job: '' }); for (const x of Object.values(v.pi)) assert.ok(x.length > 20);
  j.personagem().pais = [{ n: 'Rita Carvalho', g: 'F', vivo: false }]; assert.match(j.assDaAlma(AL).c1, /sua mãe/); assert.match(j.assDaAlma(AL).fala, /Você cresceu/);
  const p = j.personagem(); p.casarao = { on: 1, ano: 2026, preco: 1000, id: 'alma', alma: AL, fei: [], sd: 9, pi: {}, nt: { y: 0, k: 0 }, erro: 0, fim: '', end: 'Rua A, 1' }; resolve(j); assert.match(j.assEscolhe('amigo')[0], /Rita ficou/);
});

test('casarão: mortes de menores e mortes delicadas nunca viram fantasma', () => {
  for (const [age, causa, ok] of [[7, 'infarto', false], [16, 'infarto', false], [40, 'depressão', false], [40, 'overdose', false], [40, 'infarto', true]]) { const j = jogo({ age }); j.die(causa); assert.equal(!!j.almaGuarda(), ok, age + causa); }
});

test('casarão: vai para o filho que continua a vida, e jogo antigo sem casa funciona', () => {
  const j = dono(), p = j.personagem(), id = p.casarao.id; p.fil = [j.npcFamilia('F', 25, 'Filha', 'Bia Souza')]; j.die('infarto'); j.assumirFilho(p.fil[0].id); const n = j.personagem(); assert.equal(n.nome, 'Bia Souza'); assert.equal(n.casarao.id, id); assert.ok(j.assFant().n);
  const a = jogo({ age: 40, m: 0 }); delete a.personagem().casarao; a.anoCasarao(); assert.ok(a.PAT().length);
});

test('casarão: dá para resolver só no texto, e viver décadas nele não trava', () => {
  for (let s = 0; s < 6; s++) { const j = dono({ seed: sem(s) }), p = j.personagem(); let anos = 0; while (j.assQtd() < 4 && anos++ < 12) { for (let i = 0; i < 3; i++) { const r = j.assAuto(); if (r) assert.doesNotMatch(r[0], RUIM); } p.age++; j.anoCasarao(); } assert.ok(anos < 6, 'anos ' + anos); }
  const j = dono({ seed: 9 }), p = j.personagem(); p.nuc.calma = 999; for (let a = 0; a < 35 && p.vivo; a++) { p.s.sau = 90; j.ageUp(); let k = 0; while (j.Q.length && p.vivo && k++ < 60) { const q = j.Q.shift(), L = livres(q); if (L.length) L[(a + k) % L.length][1](); } j.fechar(); } assert.ok(p.log.some(y => y.l.some(l => /^Casarão/.test(l[0]))));
});
