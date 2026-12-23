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

const casa = (id, o = {}) => { const j = jogo({ age: 30, m: 900000, seed: 5, ...o }); j.id = id; j.ev(`P.casarao={on:0,fei:ASS_HIST.map(h=>h.id).filter(i=>i!=='${id}')};comprarCasarao();for(const k of ASS_ORD)P.casarao.pi[k]=2030;assSessao([true,true,true])`); return j; };
const FANT = ['carta', 'radio', 'poco', 'valsa', 'linha'];

test('fantasma: todos têm falas de encontro, namoro e casamento, e o caminho vai até o altar', () => {
  for (const id of FANT) {
    const j = casa(id), p = j.personagem(); assert.ok(j.ev("assFins().some(x=>x[0]==='romance')")); const r = j.ev("assEscolhe('romance')"); assert.doesNotMatch(r[0], RUIM); assert.equal(p.casarao.fim, 'amigo'); assert.equal(p.casarao.rom.f, 1);
    j.ev("P.casarao.rom.nv=80"); let t = 0; while (p.casarao.rom.f < 2 && t++ < 40) { p.casarao.rom.neg = 0; p.casarao.rom.nv = 80; const x = j.ev('romPedir()'); assert.doesNotMatch(x[0], RUIM); }
    assert.equal(p.casarao.rom.f, 2); assert.equal(j.ev('romCasar()'), ''); p.casarao.rom.nam -= 2; p.casarao.rom.nv = 90; const c = j.ev('romCasar()'); assert.match(c[0], /comprovante de vida/); assert.doesNotMatch(c[0], RUIM); assert.equal(p.casarao.rom.f, 3);
  }
});

test('fantasma: todos os momentos funcionam, com limite de quatro por ano', () => {
  const j = casa('carta'), p = j.personagem(); j.ev("assEscolhe('romance')"); p.casarao.rom.nv = 60;
  for (const k of ['conversa', 'encontro', 'danca', 'beijo', 'provoca']) for (let i = 0; i < 12; i++) { p.casarao.rom.u.n = 0; p.casarao.rom.nv = 60; const r = j.ev(`romAcao('${k}')`); assert.ok(r[0], k); assert.doesNotMatch(r[0], RUIM); assert.equal(p.casarao.rom.u.n, 1); }
  p.casarao.rom.u.n = 4; assert.equal(j.ev("romAcao('conversa')"), ''); assert.equal(j.ev("romAcao('noite')"), ''); assert.equal(j.Q.length, 0);
  p.casarao.rom.u.n = 0; p.casarao.rom.nv = 10; for (const k of ['beijo', 'provoca', 'noite']) assert.equal(j.ev(`romAcao('${k}')`), '');
});

test('fantasma: transar tem quatro lugares, três papéis e dá para parar nos beijos', () => {
  for (let l = 0; l < 4; l++) for (let papel = 0; papel < 3; papel++) {
    const j = casa('radio', { g: papel % 2 ? 'F' : 'M' }), p = j.personagem(); j.ev("assEscolhe('romance')"); p.casarao.rom.nv = 60; j.ev("romAcao('noite')"); const q = j.Q.shift(); assert.equal(q.ch.length, 5); q.ch[l][1]();
    const e = j.Q.shift(); assert.equal(e.t, 'Como vai ser?'); assert.equal(e.ch.length, 3); e.ch[papel][1](); assert.equal(p.casarao.rom.noites, 1); assert.equal(p.casarao.rom.u.n, 2); const u = p.log.at(-1).l.at(-1)[0]; assert.match(u, /^A dois: /); assert.doesNotMatch(u, RUIM);
  }
  const j = casa('radio'), p = j.personagem(); j.ev("assEscolhe('romance')"); p.casarao.rom.nv = 60; j.ev("romAcao('noite')"); assert.match(j.Q.shift().ch[4][1]()[0], /beijos/); assert.equal(p.casarao.rom.noites, undefined);
});

test('fantasma: menor de idade e família ficam de fora', () => {
  const j = casa('carta'), p = j.personagem(); p.age = 17; assert.equal(j.ev('romBloqueio()'), 'Só entre adultos'); assert.equal(j.ev("assFins().some(x=>x[0]==='romance')"), false); assert.equal(j.ev('romComeca()'), ''); assert.equal(j.ev("assEscolhe('romance')"), '');
  p.age = 30; j.ev("assEscolhe('romance')"); p.casarao.rom.nv = 60; p.age = 17; assert.equal(j.ev("romAcao('noite')"), ''); assert.equal(j.Q.length, 0); j.ev('romAno()'); assert.equal(p.casarao.rom, null);
  const a = casa('carta'), q = a.personagem(), alma = (n, age) => a.ev(`P.casarao.id='alma';P.casarao.alma={n:'${n}',g:'F',cor:'Parda',age:${age},L:{},nasc:1950,morte:2010,m:[],causa:'velhice'};romBloqueio()`);
  assert.equal(alma('Rita Qualquer', 70), ''); assert.equal(alma('Rita Qualquer', 12), 'Só entre adultos'); assert.match(alma(q.pais[0]?.n || (q.pais = [{ n: 'Mãe Teste' }], 'Mãe Teste'), 60), /família/);
  q.linhagem = [{ n: 'Avó Antiga' }]; assert.match(alma('Avó Antiga', 60), /família/); q.casarao.fam = 1; q.casarao.id = 'carta'; q.casarao.alma = null; assert.match(a.ev('romBloqueio()'), /família/);
});

test('fantasma: o corretor vivo vira contato comum', () => {
  const j = casa('farsa'), p = j.personagem(), n = p.conhecidos.length; const r = j.ev("assEscolhe('romance')"); assert.match(r[0], /Relações/); assert.equal(p.conhecidos.length, n + 1); const x = p.conhecidos.at(-1); assert.equal(x.n, j.ev('assFant().n')); assert.ok(x.a >= 18 && x.vivo && x.status === 'Solteiro(a)'); assert.equal(p.casarao.rom, undefined); assert.equal(j.ev('podeNamorar(P.conhecidos.at(-1))'), true);
});

test('fantasma: parceiro pode descobrir, e as três respostas funcionam', () => {
  const vistas = new Set(); for (let s = 0; s < 40 && vistas.size < 3; s++) {
    const j = casa('valsa', { seed: s + 1 }), p = j.personagem(); j.ev("assEscolhe('romance');P.casarao.rom.f=2;P.casarao.rom.nam=year();P.casarao.rom.nv=70;P.par=prepararNPC({...person('F',30,2,'Parda'),rel:80},'Namoro')");
    for (let i = 0; i < 12 && !j.Q.length; i++) j.ev('romAno()'); const q = j.Q.shift(); if (!q) continue; assert.match(q.t, /Três é demais/); assert.doesNotMatch(q.x, RUIM); const k = s % 3; const r = q.ch[k][1](); assert.doesNotMatch(r[0], RUIM); if (k === 1) assert.equal(p.casarao.rom, null); vistas.add(k);
  } assert.equal(vistas.size, 3);
});

test('fantasma: tempo, término, venda e herança', () => {
  const j = casa('poco'), p = j.personagem(); j.ev("assEscolhe('romance')"); Object.assign(p.casarao.rom, { f: 2, nv: 70, nam: j.ev('year()') - 10 }); p.age = 65; j.ev('romAno()'); const q = j.Q.shift(); assert.match(q.t, /tempo de cada um/); assert.doesNotMatch(q.x, RUIM); q.ch[1][1](); assert.equal(p.casarao.fim, 'livre'); assert.equal(p.casarao.rom, null);
  const a = casa('poco'), b = a.personagem(); a.ev("assEscolhe('romance')"); assert.doesNotMatch(a.ev('romFim()')[0], RUIM); assert.match(a.ev('romBloqueio()'), /tempo/); assert.equal(a.ev('romComeca()'), '');
  const v = casa('poco'); v.ev("assEscolhe('romance')"); const r = v.ev('venderCasarao()'); assert.match(r[0], /portão/); assert.doesNotMatch(r[0], RUIM);
  const f = casa('linha'); f.ev("assEscolhe('romance')"); Object.assign(f.personagem().casarao.rom, { f: 2, nv: 12, ult: f.ev('year()') - 3 }); assert.equal(f.ev('romAno()'), true); assert.equal(f.personagem().casarao.rom, null);
  assert.ok(b);
});

test('fantasma: desenhos e filme', () => {
  for (const id of FANT) for (const cas of [false, true]) { const j = casa(id); const h = j.ev(`CENA.quadroCasa('casal',{f:assFant(),nv:90,casado:${cas}})`); assert.ok(h.length > 800); assert.doesNotMatch(h, /undefined|NaN/); }
  const j = casa('carta'), p = j.personagem(); j.ev("assEscolhe('romance');P.casarao.rom.f=2;P.vivo=false;P.morte={ano:year(),causa:'velhice'}"); const F = j.ev('filmeFicha()'); assert.equal(F.pos.c, 'posCasal'); assert.ok(F.el.some(e => e[1] === 'Amor do outro lado')); assert.doesNotMatch(F.pos.t, RUIM); assert.doesNotMatch(j.ev('CENA.FCENA.posCasal(filmeFicha().pos)'), /undefined|NaN/); assert.ok(p);
});
