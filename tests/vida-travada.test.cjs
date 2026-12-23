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

const ev = j => j.ev;
const tela = j => ({ mc: () => j.ev("document.getElementById('mc').children"), fechada: () => j.ev("document.getElementById('modal').hidden"), clica: i => j.ev("document.getElementById('mc').children")[i].onclick() });

test('trava: escolha com erro interno fecha a janela e a vida segue', () => {
  const j = jogo({ age: 42 }), t = tela(j); j.ev("ask('Teste','x',[['Quebra',()=>{null.sal=1}],['Outra',()=>'']])"); assert.equal(t.fechada(), false); t.clica(0);
  assert.equal(j.Q.length, 0); assert.equal(t.fechada(), true); assert.equal(j.ev('open'), false); j.ev('confirmarAno()'); t.clica(0); assert.equal(j.personagem().age, 43);
});

test('trava: com erro no meio da fila, a próxima pergunta continua respondendo', () => {
  const j = jogo({ age: 42 }), t = tela(j); j.ev("globalThis.ok=0;ask('A','x',[['Quebra',()=>{null.sal=1}]]);ask('B','x',[['Vai',()=>{globalThis.ok=1;return ''}]])"); t.clica(0); assert.equal(j.Q[0].t, 'B'); t.clica(0); assert.equal(j.ev('globalThis.ok'), 1);
});

test('trava: pergunta sem nenhuma opção livre ganha saída', () => {
  const j = jogo({ age: 42 }), t = tela(j); j.ev("ask('A','x',[['Pagar',()=>'',()=>true]])"); const b = t.mc(); assert.equal(b.length, 2); assert.equal(b[1].textContent, 'Continuar'); b[1].onclick(); assert.equal(j.Q.length, 0); assert.equal(t.fechada(), true);
});

test('trava: o ano vira mesmo com um dado estragado na vida salva', () => {
  const j = jogo({ age: 42 }), t = tela(j), p = j.personagem(); p.intervalos = null; j.ev('confirmarAno()'); t.clica(0); assert.equal(p.age, 43); j.ev('Q.length=0;open=false'); j.ev('confirmarAno()'); t.clica(0); assert.equal(p.age, 44); assert.ok(Array.isArray(p.intervalos));
});

test('trava: episódio ou reality inexistente na vida salva não bloqueia o botão de avançar', () => {
  const j = jogo({ age: 42, extra: { episodio: 42, reality: { id: 'nao-existe', etapa: 1 } } }), p = j.personagem(); assert.equal(p.episodio, null); assert.equal(p.reality, null); j.ev('render()'); assert.equal(j.ev("document.getElementById('age').disabled"), false);
});

test('salvar: sem espaço, saem as cópias da volta no tempo e a vida é salva', () => {
  const j = jogo({ age: 42 }), d = {}; const LIM = 60000;
  j.ls.setItem = (k, v) => { const tot = Object.entries(d).reduce((s, [a, b]) => s + (a === k ? 0 : b.length), 0) + v.length; if (tot > LIM) throw new Error('QuotaExceededError'); d[k] = v; }; j.ls.getItem = k => d[k] ?? null; j.ls.removeItem = k => { delete d[k]; };
  const p = j.personagem(); p.enche = 'x'.repeat(9000); for (let a = 0; a < 8; a++) { j.ev('voltaGuardar()'); p.age++; p.enche += 'y'.repeat(2500); j.ev('save()'); assert.equal(JSON.parse(d['vida-br']).age, p.age); }
  assert.ok(j.ev('VOLTA.length') < 5); p.enche = 'x'.repeat(70000); j.ev('save()'); assert.ok(d['vida-br']);
});

test('emprego: quem perde o cargo perde o clube ou a emissora, e a pergunta atrasada não quebra', () => {
  const j = jogo({ age: 41 }), p = j.personagem(); j.ev("P.tec={...(P.tec||{}),ativo:true,clube:Object.keys(CLUBES)[0],sel:false,contrato:{fim:year(),sal:9000,ini:year()},elenco:[],hist:[]};P.com={...(P.com||{}),ativo:true,emp:'TV Teste',hist:[]};P.job=null"); j.ev('acertaVinculo()'); assert.equal(p.tec.clube, null); assert.equal(p.tec.contrato, null); assert.equal(p.com.ativo, false);
  assert.ok(p.log.at(-1).l.some(l => /outra pessoa/.test(l[0]))); assert.doesNotMatch(JSON.stringify(p.log), RUIM); const n = p.log.at(-1).l.length; j.ev('acertaVinculo()'); assert.equal(p.log.at(-1).l.length, n);
  const c = jogo({ age: 41 }); c.ev("P.tec={...(P.tec||{}),ativo:true,clube:Object.keys(CLUBES)[0]};P.job={n:'Técnico',sal:9000,tec:1};acertaVinculo()"); assert.ok(c.personagem().tec.clube);
});

test('propostas: contrato com estúdio acima da fama atual ainda gera proposta', () => {
  const j = jogo({ age: 30 }); const n = j.ev("(()=>{const es=Object.keys(PN_ESTUDIOS);P.porno={fama:0,contrato:{est:es[es.length-1]}};return pnPropostas().length})()"); assert.equal(n, 3);
});
