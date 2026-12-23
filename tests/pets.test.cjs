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

const semDin = { m: 9000000 };
const arte = j => j.ev('PET_CAES_TXT.length') > 0;

test('pets: todas as raças têm código válido, nome único e desenho próprio', () => {
  const j = jogo({ age: 30 }); assert.ok(arte(j)); const r = j.ev("(()=>{const L=petListas(),ruim=[],vis=new Set();for(const e of ['cao','gato'])for(const x of L[e]){for(const v of x.pel){const h=e==='cao'?PA.cao(x.cod,v,{nome:x.n}):PA.gato(x.cod,v,x.ol);if(/undefined|NaN/.test(h)||h.length<1500)ruim.push(x.n+' '+v)}vis.add(e+x.n)}return {c:L.cao.length,g:L.gato.length,u:vis.size,ruim}})()");
  assert.equal(r.c, 397); assert.equal(r.g, 85); assert.equal(r.u, 482); assert.equal(r.ruim.length, 0, r.ruim.join());
  const d = j.ev("['Dachshund de Pelo Curto','Lulu da Pomerânia','Dálmata','Greyhound','Puli','Pug','Husky Siberiano'].map(n=>{const r=petRaca('cao',n);return PA.cao(r.cod,r.pel[0],{nome:n,sd:7}).replace(/pc\\d+/g,'')})"); assert.equal(new Set(d).size, 7);
});

test('pets: exóticos têm desenho, preço coerente e regra clara', () => {
  const j = jogo({ age: 30 }); const r = j.ev("Object.entries(PET_EXO).map(([k,x])=>({k,x,h:petExoArte(k),f:petExoArte(k,{filhote:1})}))"); assert.equal(r.length, 39);
  for (const { k, x, h, f } of r) { assert.doesNotMatch(h + f, /undefined|NaN/, k); assert.ok(h.length > 700, k); assert.ok(x.v > 0 && x.c > 0 && x.x, k); if (x.t === 'dom') assert.ok(x.p && !x.f, k); if (x.t === 'aut') assert.ok(x.p > x.f && x.ib > 0, k); if (x.t === 'pro') assert.ok(!x.p && x.f && x.ib > 0, k); }
});

test('pets: compra com nome, pelagem e sexo escolhidos, e nome trocado depois', () => {
  const j = jogo({ age: 30, ...semDin }), p = j.personagem(), m = p.m; const r = j.ev("petCompraRaca('cao','Labrador Retriever',{n:'  Boleto <b> ',g:'F',pel:'spp'})"); assert.match(r[0], /Boleto/); const x = p.pets.l[0]; assert.equal(x.n, 'Boleto b'); assert.equal(x.g, 'F'); assert.equal(x.pel, 'spp'); assert.ok(p.m < m);
  j.ev(`petRenomeia(${x.id},'Dona Neide')`); assert.equal(x.n, 'Dona Neide'); assert.equal(j.ev(`petRenomeia(${x.id},'   ')`), ''); assert.equal(x.n, 'Dona Neide'); j.ev(`petRenomeia(${x.id},'${'a'.repeat(60)}')`); assert.equal(x.n.length, 18);
  const pobre = jogo({ age: 30, m: 10 }); assert.match(pobre.ev("petCompraRaca('cao','Golden Retriever',{})")[0], /insuficiente/); assert.equal(pobre.personagem().pets?.l.length || 0, 0);
});

test('pets: abrigo muda por ano, não repete bicho e respeita o limite da casa', () => {
  const j = jogo({ age: 30 }), p = j.personagem(); const a = j.ev('petAbrigo()'); assert.equal(a.length, 6); assert.equal(j.ev('petAbrigo()'), a); j.ev("petAdota(0,'Pão')"); assert.equal(p.pets.l[0].n, 'Pão'); assert.equal(j.ev('petAdota(0)'), '');
  for (let i = 1; i < 6; i++) j.ev(`petAdota(${i})`); p.age++; assert.notEqual(j.ev('petAbrigo()'), a); j.ev('petAdota(1)'); j.ev('petAdota(2)'); assert.equal(p.pets.l.length, 8); assert.match(j.ev('petAdota(3)')[0], /já tem 8/);
});

test('pets: criança depende dos pais e não compra silvestre', () => {
  let sim = 0, nao = 0; for (let s = 1; s < 40; s++) { const j = jogo({ age: 9, seed: s }), p = j.personagem(), c = p.caixaCent; const r = j.ev("petAdota(1,'Bidu')"); p.pets.l.length ? sim++ : nao++; assert.doesNotMatch(r[0], RUIM); assert.equal(p.caixaCent, c); if (!p.pets.l.length) assert.match(j.ev('petAdota(2)')[0], /já pediu/); }
  assert.ok(sim > 10 && nao > 3); const k = jogo({ age: 12, ...semDin }); assert.match(k.ev("petCompraExo('arara',true,{})")[0], /18 anos/); assert.match(k.ev("petCompraExo('onca',false,{})")[0], /18 anos/); assert.equal(jogo({ age: 3 }).ev('petBloqueio()'), 'A partir dos 4 anos');
  const m = jogo({ age: 10 }), q = m.personagem(); m.ev("petNovo({e:'cao',cod:'3nssc2',pel:'sff',n:'Rex',a:3})"); const antes = q.caixaCent; m.ev("petAcao(1,'banho')"); assert.equal(q.caixaCent, antes);
});

test('pets: cuidados mudam o bicho, com três momentos por ano', () => {
  const j = jogo({ age: 30, ...semDin }), p = j.personagem(); const esp = ['cao', 'gato', 'papagaio', 'coelho', 'jabuti', 'onca']; for (const e of esp) j.ev(`petNovo({e:'${e}',cod:'${e === 'gato' ? 'nncnn' : '3nssc2'}',pel:'${e === 'gato' ? 'tfc' : 'sff'}',n:'Zeca',a:3,doc:${e === 'onca' ? 0 : 1}})`);
  for (const x of p.pets.l) for (const a of ['passear', 'brincar', 'treinar', 'carinho', 'vet', 'banho', 'castrar', 'concurso', 'postar']) for (let i = 0; i < 6; i++) { x.u.n = 0; x.vac = 0; x.lindo = 0; x.conc = 0; x.tr = i * 15; p.s.sau = 100; const r = j.ev(`petAcao(${x.id},'${a}')`); if (r) { assert.doesNotMatch(r[0], RUIM, a); } else assert.notEqual(x.e, 'cao', a + i + (a === 'castrar' ? ' ' : '')) || 1; if (a === 'castrar') break; }
  const c = p.pets.l[0]; c.u = { y: 0, n: 0 }; for (let i = 0; i < 3; i++) assert.ok(j.ev(`petAcao(${c.id},'brincar')`)); assert.equal(j.ev(`petAcao(${c.id},'brincar')`), ''); c.vac = 0; assert.ok(j.ev(`petAcao(${c.id},'vet')`)); c.tr = 100; assert.equal(j.ev(`petTruques(petDe(${c.id})).length`), 6);
});

test('pets: todos os acontecimentos funcionam em todas as opções', () => {
  const n = jogo({ age: 30 }).ev('PET_EV.length'); assert.equal(n, 20); for (let e = 0; e < n; e++) for (let o = 0; o < 3; o++) for (let s = 1; s < 5; s++) {
    const j = jogo({ age: 30, seed: s * 7 + o, ...semDin }), p = j.personagem(); const id = j.ev(`(()=>{const e=PET_EV[${e}];for(const [k,c,v] of [['cao','3nssc2','sff'],['gato','nncnn','tfc'],['papagaio'],['coelho'],['jiboia'],['onca']]){const p=petNovo({e:k,cod:c,pel:v,n:'Zeca',g:'F',a:3,vin:70});p.tr=60;if(e[1](p)){P.pets.l=[p];petEvento(p,e);return p.id}petSai(p)}})()`); assert.ok(id, 'evento ' + e);
    const q = j.Q.shift(); assert.doesNotMatch(q.t + q.x + q.ch.map(c => c[0]).join(), /undefined|NaN|\{n\}|null/); if (!q.ch[o]) continue; const r = q.ch[o][1](); assert.doesNotMatch(JSON.stringify(r), /undefined|NaN|\{n\}|null/, q.t); if (p.vivo) assert.ok(r && r[0], q.t);
  }
});

test('ibama: quem tem documento não é multado, quem não tem pode ser', () => {
  const j = jogo({ age: 30, ...semDin }), p = j.personagem(); j.ev("petCompraExo('arara',true,{n:'Rio'});petCompraExo('coelho',true,{})"); assert.equal(j.ev('petRisco()'), 0); assert.equal(j.ev('petIbama()'), false); assert.equal(p.pets.l[0].doc, 1);
  j.ev("petNovo({e:'mico',doc:0,n:'Zé'})"); const r0 = j.ev('petRisco()'); assert.ok(r0 > .25 && r0 < .4); j.ev("petAcao(P.pets.l[2].id,'postar')"); assert.ok(j.ev('petRisco()') > r0); const m = p.m; j.ev('petIbama()'); const q = j.Q.shift(); assert.match(q.t, /Ibama/); assert.equal(q.ch.length, 4); const r = q.ch[0][1](); assert.match(r[0], /R\$ 3\.000/); assert.ok(p.m < m); assert.equal(p.pets.l.length, 2); assert.equal(p.pets.ib.n, 1);
});

test('ibama: esconder, falsificar e subornar têm consequência, e a prisão existe', () => {
  let presos = 0, escapou = 0; for (let s = 1; s < 60; s++) for (const o of [1, 2, 3]) { const j = jogo({ age: 30, seed: s, ...semDin }), p = j.personagem(); j.ev("petNovo({e:'onca',doc:0,n:'Zé'})"); j.ev('petIbama()'); const r = j.Q.shift().ch[o][1](); assert.doesNotMatch(JSON.stringify(r), RUIM); if (p.prisao?.restantes > 0) presos++; if (p.pets.l.length) escapou++; else assert.equal(p.pets.ib.n, 1); }
  assert.ok(presos > 60, 'presos ' + presos); assert.ok(escapou > 5, 'escapou ' + escapou);
});

test('ibama: entrega voluntária não tem multa', () => {
  const j = jogo({ age: 30, ...semDin }), p = j.personagem(); j.ev("petNovo({e:'tigre',doc:0,n:'Zé'})"); const m = p.m; const r = j.ev('petEntrega(P.pets.l[0].id)'); assert.match(r[0], /Sem multa/); assert.equal(p.m, m); assert.equal(p.pets.l.length, 0); assert.equal(p.pets.ib.n, 0);
});

test('pets: envelhecem, custam, partem com despedida e o jabuti passa de geração', () => {
  const j = jogo({ age: 30, ...semDin }), p = j.personagem(); j.ev("petNovo({e:'cao',cod:'3nssc2',pel:'sff',n:'Rex',a:12,vin:80})"); const x = p.pets.l[0]; x.vida = 13; const m = p.m; j.ev('petAno()'); assert.ok(p.m < m); assert.equal(p.pets.l.length, 0); const q = j.Q.shift(); assert.match(q.t, /Rex/); assert.equal(q.ch.length, 3); assert.doesNotMatch(q.ch[0][1]()[0], RUIM); assert.equal(p.pets.melhor.n, 'Rex');
  j.ev("petNovo({e:'jabuti',n:'Tufão',a:20,vin:50})"); const h = j.ev('petHeranca(P)'); assert.equal(h.l[0].n, 'Tufão'); assert.equal(h.l[0].vin, 30); assert.equal(h.ib.n, 0); assert.equal(j.ev('petHeranca({})'), null);
});

test('pets: o vira-lata da infância é um pet, e o companheiro entra no filme', () => {
  const j = jogo({ age: 5 }), p = j.personagem(); j.ev("petCaramelo('Paçoca')"); assert.equal(p.pets.l[0].n, 'Paçoca'); assert.equal(p.pets.l[0].r, 'SRD'); p.vivo = false; p.morte = { ano: 2060, causa: 'velhice' }; const F = j.ev('filmeFicha()'); assert.ok(F.el.some(e => e[0] === 'Paçoca')); const h = j.ev('CENA.FCENA.bicho()'); assert.match(h, /pet-svg/); assert.doesNotMatch(h, /undefined|NaN/);
});

test('crime: prometer ao filho que vai sair dessa vida não dá erro', () => {
  const j = jogo({ age: 30 }), p = j.personagem(); p.crime.respeito = 10; const f = j.ev("(()=>{for(const L of [typeof EV_CRIME!=='undefined'?EV_CRIME:null,typeof EVENTOS_CRIME!=='undefined'?EVENTOS_CRIME:null])if(L){const e=L.find(x=>x.id==='filho-pergunta');if(e)return e}})()"); assert.ok(f, 'evento'); const r = f.ch[2][1](); assert.match(r[0], /prometeu/); assert.equal(p.crime.respeito, 6);
});
