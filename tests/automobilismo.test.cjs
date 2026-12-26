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

const TX = /undefined|NaN|@|\{\w+\}|\[object/;
const H = { ed: 0, pais: [{ n: 'Ana Souza', g: 'F', a: 50, rel: 70, vivo: true }, { n: 'Rui Souza', g: 'M', a: 52, rel: 70, vivo: true }] };
const lib = j => { j.Q.length = 0; j.ev('open=false'); };
const pil = (j, k) => { lib(j); return j.ev(`executarAcao('pil:${k}')`); };
function piloto(j, k, e = 0, h = 90) {
  const p = j.personagem(); if (!p.au.on) pil(j, 'on'); lib(j);
  j.ev(`(()=>{const a=P.au;for(const k in AU_AT)a[k]=${h};for(const k in a.ad)a.ad[k]=100;a.rep=70;a.fa=70;a.les=0})()`); p.condicionamento = 85;
  if (k) j.ev(`(()=>{const p=!!AU_CAT['${k}'].pro;auAssina('${k}',${e},{sal:p?200000:0,anos:2});P.m=9e7;auAbre()})()`);
  return p;
}
const CATS = jogo().ev('Object.keys(AU_CAT)');

test('categorias, equipes, pistas e patrocinadores: dados completos e nomes reais', () => {
  const j = jogo(); assert.equal(CATS.length, 25); const txt = j.ev('JSON.stringify([AU_EQ,AU_PAT,AU_PI,AU_CAT,AU_ESP])'); assert.doesNotMatch(txt, /undefined|NaN/);
  for (const n of ['Ferrari', 'McLaren', 'Mercedes', 'Red Bull', 'Williams', 'Aston Martin', 'Toyota', 'Honda', 'Yamaha', 'Ducati', 'Chevrolet', 'Ford', 'Porsche', 'Petrobras', 'Interlagos', 'Mônaco', 'Daytona', 'Le Mans']) assert.ok(txt.includes(n), n);
  const grupos = j.ev('AU_GRP.flatMap(g=>g[2])'); assert.deepEqual([...grupos].sort(), [...CATS].sort());
  for (const k of CATS) { const C = j.ev(`AU_CAT['${k}']`), E = j.ev(`AU_EQ['${k}']`); assert.ok(E.length >= 4, k); assert.ok(j.ev(`!!AU_VE['${C.v}']`), k); assert.ok(C.i[0] < C.i[1]); assert.ok(C.g >= 10, k); for (const e of E) { assert.ok(e[1] >= 45 && e[1] <= 98, k + e[0]); assert.match(e[2] + e[3], /^#[0-9a-f]{3,6}#[0-9a-f]{3,6}$/i); } }
});

test('calendário: toda etapa tem nome, traçado fechado e bandeira', () => {
  const j = jogo(); for (const k of CATS) { lib(j); const p = piloto(jogo({ age: k === 'cad' ? 9 : k === 'jun' ? 13 : 24, m: 9e7, extra: H }), k); assert.ok(p.au.t, k); assert.ok(p.au.t.cal.length >= 5, k); for (const id of p.au.t.cal) { assert.doesNotMatch(j.ev(`auGP('${k}','${id}')+auPN('${id}')`), TX, k + id); assert.notEqual(j.ev(`auPN('${id}')`), 'Autódromo', k + id); const T = j.ev(`auTrac('${id}')`); assert.ok(T.M > 100); assert.ok(T.k.every(Number.isFinite), id); } }
});

test('eventos: 130 da vida, 40 do rádio e as entrevistas, com toda opção limpa nos dois gêneros', () => {
  const j0 = jogo(); assert.equal(j0.ev('AU_EV.length'), 130); assert.equal(j0.ev('new Set(AU_EV.map(e=>e[1]+e[0])).size'), 130); assert.equal(j0.ev('AU_SIT.length'), 40); assert.ok(j0.ev('AU_COL.length') >= 6);
  for (const k of j0.ev('Object.keys(AU_COND)')) assert.ok(j0.ev(`AU_EV.some(e=>e[0]==='${k}')`), k);
  const ok = new Set('ri lu ch pn fr ac fa rep eg cq rv fm pa co sp les ad mt po pn2 da out m f s i a seg'.split(' '));
  for (const g of ['M', 'F']) {
    const j = jogo({ age: 28, g, m: 9e7, extra: H }), p = piloto(j, 'f1'); j.ev("P.au.cq=auGente('f1');P.au.cq.r=50;P.au.rv={...auGente('f1'),am:0,k:'f1'}");
    const dono = j.ev("(()=>{const a=JSON.parse(JSON.stringify(P));return JSON.stringify(a)})()");
    for (const [arr, op] of [['AU_EV', 4], ['AU_SIT', 4], ['AU_COL', 1]]) for (let i = 0; i < j.ev(arr + '.length'); i++) {
      const e = j.ev(`${arr}[${i}]`), id = arr + (arr === 'AU_COL' ? i : e[0]);
      assert.ok(e[op].length >= 2, id); assert.doesNotMatch(j.ev(`auTx(${JSON.stringify(e.slice(0, op).filter(x => typeof x === 'string').join(' '))})`).replace(/@/g, ''), TX, id);
      for (let o = 0; o < e[op].length; o++) { const O = e[op][o]; for (const ef of [O[1], O[4]]) if (ef) for (const k of Object.keys(ef)) assert.ok(ok.has(k), id + ' ' + k);
        for (let r = 0; r < (O[3] ? 5 : 1); r++) { j.ev(`P=JSON.parse(${JSON.stringify(dono)})`); lib(j); if (arr === 'AU_SIT') j.ev("auAtual={id:'interlagos',N:22,pos:8,pneu:80,dano:0}"); const z = j.ev(`(()=>{const b=auOps(${arr}[${i}][${op}])[${o}],r=b[1]();return b[0]+'|'+[].concat(r).join('|')})()`); assert.doesNotMatch(z, TX, id + o); assert.ok(Number.isFinite(j.personagem().m), id); j.ev('auAtual=null'); } }
    }
  }
});

test('escada até a Fórmula 1: superlicença, idade e campeão que não volta', () => {
  const j = jogo({ age: 20, m: 9e7, extra: H }), p = piloto(j), a = p.au, y = j.ev('year()'); a.sl = []; a.camp = [];
  assert.match(j.ev("auMotCat('f1')"), /Superlicença: 0 de 40/); a.sl = [{ y, p: 40 }]; assert.equal(j.ev("auMotCat('f1')"), '');
  a.sl = []; a.camp = [{ y: y - 1, k: 'f1', e: 9, pos: 15, pt: 1, w: 0 }]; assert.equal(j.ev("auMotCat('f1')"), '');
  a.camp = [{ y: y - 1, k: 'f2', e: 0, pos: 1, pt: 1, w: 0 }]; assert.match(j.ev("auMotCat('f2')"), /campeão/); assert.match(j.ev("auMotCat('cad')"), /Até os/);
  a.camp[0].pos = 2; a.sl = [{ y, p: 40 }]; assert.ok(j.ev("AU_EQ.f1.some((q,e)=>auOferta('f1',e).ok)"), 'vice da F2 acha vaga'); a.susp = y + 1; assert.match(j.ev("auMotCat('stock')"), /suspensa/);
  p.age = 17; a.susp = 0; assert.match(j.ev("auMotCat('f1')"), /18 anos/);
});

test('temporada inteira em todas as categorias fecha com campeão, pontos e histórico', () => {
  for (const [n, k] of CATS.entries()) {
    const j = jogo({ age: k === 'cad' ? 9 : k === 'jun' ? 13 : 26, seed: 100 + n, m: 9e7, extra: H }), p = piloto(j, k); assert.ok(p.au.t && !p.au.t.fim, k); const C = j.ev(`AU_CAT['${k}']`); assert.equal(p.au.t.gd.length, C.g - 1, k);
    pil(j, 'simt'); if (!p.vivo) continue; assert.equal(p.au.t.fim, 1, k); const c = p.au.camp.at(-1); assert.equal(c.k, k); assert.ok(c.pos >= 1 && c.pos <= C.g, k); const T = j.ev('auTab(P.au.t)'); for (let i = 1; i < T.length; i++) assert.ok(T[i - 1].pt >= T[i].pt, k);
    if (C.sl) assert.equal(p.au.sl.reduce((s, x) => s + x.p, 0), C.sl[c.pos - 1] || 0); const h = j.folha('c', 'aut'); assert.doesNotMatch(h, TX, k); assert.ok(h.includes(C.n.replace(/'/g, '&#39;')), k);
  }
});

test('mercado, patrocínio, treinos e mudança de modalidade respeitam limites', () => {
  const j = jogo({ age: 24, m: 9e7, extra: H }), p = piloto(j, null, 0, 50), a = p.au; assert.equal(pil(j, 'corre'), false);
  assert.ok(pil(j, 'merc')); assert.ok(a.ct); for (let i = 0; i < 8; i++) pil(j, 'pat'); assert.ok(a.pat.length >= 1 && a.pat.length <= 5); assert.equal(new Set(a.pat.map(x => x.n)).size, a.pat.length);
  let n = 0; for (let i = 0; i < 9; i++) if (pil(j, 'tr:fis')) n++; assert.equal(n, 5); assert.equal(pil(j, 'ada:moto'), false); const co = p.condicionamento; assert.ok(co <= 100);
  j.ev('P.au.a={y:0,n:0};P.au.ad.moto=0'); assert.ok(pil(j, 'ada:moto')); assert.ok(a.ad.moto > 0); assert.equal(pil(j, 'ada:nada'), false); assert.equal(pil(j, 'esp:nada'), false);
});

test('provas avulsas e tríplice coroa', () => {
  const j = jogo({ age: 30, m: 9e8, extra: H }), p = piloto(j); assert.equal(j.ev('Object.keys(AU_ESP).length'), 10);
  for (const k of j.ev('Object.keys(AU_ESP)')) { p.vivo = true; p.au.les = 0; p.au.feito = {}; lib(j); assert.equal(j.ev(`auMotEsp('${k}')`), '', k); assert.ok(pil(j, 'esp:' + k), k); if (!p.vivo) continue; assert.equal(p.au.esp.at(-1).k, k); assert.equal(pil(j, 'esp:' + k), false, 'só uma por ano'); }
  p.vivo = true; p.au.esp = []; Object.assign(p.au, { mon: 0, ind5: 0, lem: 0 }); assert.equal(j.ev('auTriplice().join()'), 'false,false,false'); p.au.mon = 1; p.au.esp = [{ k: 'indy500', pos: 1 }, { k: 'lemans', pos: 1 }]; assert.equal(j.ev('auTriplice().join()'), 'true,true,true');
});

test('mortes na pista têm cena e explicação próprias, sem sangue', () => {
  const j = jogo({ age: 30 }); piloto(j, 'f1'); for (const [d, k] of [['numa batida em alta velocidade', 'aupista'], ['numa queda de moto', 'aumoto'], ['num rali, fora da estrada', 'aurali'], ['no TT da Ilha de Man', 'auilha']]) { const c = 'um acidente na pista, ' + d; assert.equal(j.ev(`CENA.chave('${c}')`), k); assert.ok(j.explicarMorte(c).porque.length > 20); for (const x of j.ev(`CENA.R.${k}[2].map(c=>[c[0](),typeof c[1]==='function'?c[1]():c[1]].join('|'))`)) assert.doesNotMatch(x, /undefined|NaN|sangue/, k); }
});

test('dono de equipe, comentarista, aposentadoria, prisão e save antigo', () => {
  const j = jogo({ age: 41, m: 9e7, extra: H }), p = piloto(j, 'stock'); pil(j, 'simt'); assert.ok(p.vivo); pil(j, 'apos'); const q = j.Q[0]; q.ch[0][1](); assert.equal(p.au.fase, 2); assert.equal(pil(j, 'corre'), false); assert.ok(pil(j, 'com')); assert.match(j.occ(), /Comentarista/i);
  assert.ok(pil(j, 'dono:0')); assert.match(j.occ(), /Don[oa] da/); assert.ok(pil(j, 'dn:niv')); assert.equal(pil(j, 'dn:niv'), false); for (let i = 0; i < 12; i++) { p.age++; lib(j); j.ev('auAnoDono()'); assert.ok(Number.isFinite(p.m)); } assert.doesNotMatch(j.folha('c', 'aut'), TX);
  const v = JSON.parse(JSON.stringify(p)); delete v.au; assert.equal(j.ev(`migrate(${JSON.stringify(v)})`).au.fase, 0);
  const k = jogo({ age: 28, m: 9e7, extra: H }), z = piloto(k, 'f1'); z.prisao = { ...z.prisao, restantes: 5 }; k.ev('anoAuto()'); assert.equal(z.au.ct, null); assert.equal(z.au.pat.length, 0);
});

test('vidas inteiras: o ano sempre vira e o save não quebra', () => {
  for (let s = 0; s < 4; s++) { const j = jogo({ age: 8, seed: 900 + s * 13, g: s % 2 ? 'F' : 'M', m: 40000, extra: { ...H, cls: 3, cy: { ult: { acid: 9999 } } /* sem o acidente que leva a 2167 */ } }), p = j.personagem(); pil(j, 'on'); let n = 0;
    while (p.vivo && p.age < 60 && n++ < 60) { const a0 = p.age; for (const t of ['sim', 'fis', 'pne', 'psi']) pil(j, 'tr:' + t); pil(j, 'pat'); if (!p.au.ct) pil(j, 'merc'); if (n % 2) { pil(j, 'abre'); pil(j, 'simt'); } lib(j); p.episodio = null; if (!p.vivo) break; j.ageUp(); let g = 0; while (j.Q.length && p.vivo && g++ < 60) { const q = j.Q.shift(), L = livres(q); assert.ok(L.length, q.t); L[(n + g) % L.length][1](); } lib(j); assert.ok(!p.vivo || p.age === a0 + 1, 'ano preso em ' + a0); assert.doesNotMatch(JSON.stringify(p.au), /NaN|undefined|null,"on"/); }
    assert.ok(p.au.camp.length > 3 || !p.vivo, 'correu'); }
});

test('minigames: sem tocar em nada, toda prova termina com nota válida', () => {
  const j = jogo({ age: 28 }); piloto(j, 'f1'); const c = "c1:'#dc0000',c2:'#fff200',ca:'#fff',cb:'#000',N:22,pos:8,km:300,hab:.6,nu:7";
  for (const [f, o] of [['auJPista', "id:'interlagos',v:'formula',modo:'volta'"], ['auJPista', "id:'monaco',v:'formula',modo:'briga'"], ['auJPista', "id:'daytona',v:'nascar',modo:'briga'"], ['auJPista', "id:'mugello',v:'moto',modo:'briga',ch:1"], ['auJPista', "id:'sertoes',v:'rali',modo:'rali'"], ['auJLarga', "id:'interlagos',v:'formula'"], ['auJPit', "id:'interlagos',v:'formula'"], ['auJArr', "v:'stock'"], ['auJDri', "v:'stock'"]]) {
    const g = j.ev(`(()=>{const D=${f}({${o},${c}}),g=D.ini({hab:.6});let t=0;while(!g.fim&&t<400){D.passo(g,.016,{},375,600);t+=.016}return {fim:g.fim,q:g.q,t}})()`); assert.ok(g.fim, f + o); assert.ok(g.q >= 0 && g.q <= 1, f + o + g.q); assert.ok(g.t < 200, f + o + g.t);
  }
});

test('a curva aparece na tela com antecedência e o carro obedece com ajuda no volante', () => {
  const j = jogo({ age: 26 }), p = piloto(j, 'f1'); assert.equal(p.au.vol, undefined, 'a ajuda vem ligada');
  for (const [id, v] of [['interlagos', 'formula'], ['monaco', 'formula'], ['spa', 'formula'], ['granja', 'kart'], ['cascavel', 'stock'], ['bristol', 'nascar'], ['mugello', 'moto'], ['sertoes', 'rali']]) {
    // tela de celular: em 90% da volta, o centro da pista fica visível por mais de 1,5 segundo
    const s = j.ev(`(()=>{const tr=auTrac('${id}'),V=AU_VE['${v}'],vp=auPista({id:'${id}',v:'${v}',modo:'volta',hab:.55}).vp,M=tr.M,R=[];for(let z=0;z<M;z+=5){let x=0,dx=0,t=0;for(let n=1;n<110;n++){x+=dx;dx+=auDobra(tr.k[(z+n)%M],V);t+=1/(vp[(z+n)%M]*V.vm);if(Math.abs(x)/((n+5.4)*200)*142>375*.5)break}R.push(t)}R.sort((a,b)=>a-b);return R[Math.floor(R.length*.1)]})()`); assert.ok(s > 1.5, id + ' ' + s);
    // reflexo de 0,35 s, uma tecla por vez: termina a volta sem sair da pista
    const h = j.ev(`(()=>{const D=auJPista({id:'${id}',v:'${v}',modo:'${v === 'rali' ? 'rali' : 'volta'}',hab:.5,N:20,pos:8}),g=D.ini(),h=[],T={};let n=0,f=0;while(!g.fim&&n++<9000){h.push(g.x);const a=h[Math.max(0,h.length-22)];T.e=a>.22?1:0;T.d=a<-.22?1:0;D.passo(g,1/60,T,375,650);if(Math.abs(g.x)>1.04)f++}return {fim:g.fim,ab:g.ab,fora:f/n,q:g.q}})()`); assert.ok(h.fim && !h.ab && h.fora < .03 && h.q > .5, id + JSON.stringify(h));
  }
});
