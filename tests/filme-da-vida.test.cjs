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
      FILME_TIPOS,filmeFicha,filmeRoteiro,filmeGuarda,filLook,filFrase,die,novoNuc,novoClima,novoFuturo,noErmo,nkConvite,anoTensao,nkTensao,nkBombas,nkEscolha,nkInicia,nkSair,nkExp,nkPasso,nkAutoExp,nkFimExp,nkExplorar,nkArc,nkFunda,nkAnoCidade,nkOps,nkMorre,nkGente,anoNk,executarNk,renderNk,NK_LUG,NK_INI,NK_ARC,NK_CEV,NK_ABR,NK_ERM,NK_COMP,NK_FAC,NK_OBRA,NK_LEI,NK_SITIO,CLIMA_MEDIDAS,ACOES_POL,climaS,anoClima,climaCrise,FUT_DESTINOS,anoFuturo,futMaquina,futEntrar,futComeca,futVolta,emFuturo,assumirFilho,npcFamilia,render,localExibido,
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
const vida = (linhas, o = {}, causa = 'infarto') => { const j = jogo({ age: 60, seed: 77, ...o }), p = j.personagem(); p.log = Array.from({ length: p.age + 1 }, (_, a) => ({ a, l: linhas.filter(x => x[0] === a).map(x => [x[1], x[2] || '']) })); j.die(causa); j.fechar(); return j; };
const BASE = [[6, 'Apareceu um vira-lata caramelo no portão e sua família adotou.', 'good'], [15, 'Foi correspondido! Primeiro beijo atrás da quadra.', 'r good'], [18, 'Você terminou o ensino médio com média 7,1. Formatura!', 'good'], [28, 'Convocação cumprida: você embarcou para a guerra.', 'bad'], [40, 'Iara Martins, mãe, faleceu aos 73 anos. Como você vai lidar com a despedida?', '']];

test('filme: abre, passa pelos momentos em ordem e fecha, com duração de curta', () => {
  const j = vida(BASE), R = j.filmeRoteiro(); assert.equal(R[0].c, 'titulo'); assert.equal(R[1].c, 'nasc'); assert.equal(R.at(-1).c, 'fim');
  assert.equal(R.slice(2, -2).map(m => m.c).join(), 'bicho,amor,formatura,guerra,luto'); assert.equal(R[6].t, 'Iara Martins, mãe, faleceu aos 73 anos.');
  for (let i = 3; i < R.length; i++) assert.ok(R[i].a >= R[i - 1].a); const d = R.reduce((s, m) => s + m.d, 0); assert.ok(d > 25 && d < 130, d);
});

test('filme: contas, avisos e assuntos íntimos ficam só no diário', () => {
  const fora = ['Parcela em atraso: Imposto de carro · R$ 900', 'Depressão: sem tratamento, piorando.', 'Você sofreu um abuso e contou para a sua mãe.', 'Vocês fizeram sexo e foi bom para os dois.', 'Mais um ano em cativeiro: a comida racionada.', 'Você teve uma recaída depois de dois anos limpo.', 'Boletim do 5º ano: média 7,2 em tudo!', 'A programação da cidade terminou sem grandes mudanças.'];
  const j = vida(fora.map((t, i) => [20 + i, t, 'bad'])); assert.equal(j.filmeRoteiro().length, 4);
  assert.equal(j.filFrase('Você foi preso(a). Pena fictícia: 6 ano(s). Motivo: Fuga. Unidade: Cadeia pública.'), 'Você foi preso. Pena de 6 anos. Motivo: Fuga.'); assert.ok(j.filFrase('palavra '.repeat(60)).length <= 150);
});

test('filme: a cena combina com o fato, e não com a palavra solta', () => {
  const c = t => { const m = vida([[30, t, 'bad']]).filmeRoteiro()[2]; return m.c; };
  assert.equal(c('Anarriê! Você foi o destaque da quadrilha.'), 'junina'); assert.equal(c('Você foi assaltada no ônibus e levaram seu celular.'), 'ruim2'); assert.notEqual(c('Terminou em briga feia, e agora vocês estão em guerra fria.'), 'guerra'); assert.notEqual(c('Os homens largaram as cabras e fugiram. Ninguém foi preso.'), 'prisao'); assert.equal(c('Você foi preso(a). Pena fictícia: 6 ano(s). Motivo: Fuga.'), 'prisao');
});

test('filme: todos os quadros desenham em qualquer idade, sexo e região', () => {
  const j0 = jogo(); for (const x of j0.FILME_TIPOS) assert.ok(j0.CENA.FCENA[x[3]], x[0]); assert.ok(Object.keys(j0.CENA.FCENA).length >= 48);
  for (const [i, reg] of ['N', 'NE', 'CO', 'SE', 'S'].entries()) { const j = vida(BASE, { reg, g: i % 2 ? 'F' : 'M' }), p = j.personagem(); p.pais = [j.npcFamilia('F', 85, 'Mãe', 'Iara Souza'), j.npcFamilia('M', 88, 'Pai', 'Davi Souza')]; p.par = i % 2 ? j.npcFamilia('M', 60, 'Par', 'Enzo Lima') : null; p.fil = [j.npcFamilia('F', 25, 'Filha', 'Bia Souza')];
    for (const c of Object.keys(j.CENA.FCENA)) for (const a of [0, 7, 16, 60]) { const s = j.CENA.quadroFilme({ c, a, t: 'Bia Souza nasceu.', quem: p.fil[0] }); assert.ok(s.length > 500, c); assert.doesNotMatch(s, /undefined|NaN/, c + a); } }
});

test('filme: não mexe no personagem nem no sorteio, e sai sempre igual', () => {
  const j = vida(BASE), p = j.personagem(), antes = JSON.stringify(p), a = JSON.stringify(j.filmeFicha()); assert.equal(JSON.stringify(j.filmeFicha()), a); assert.equal(JSON.stringify(p), antes);
});

test('filme: morte de criança e morte delicada não têm piada', () => {
  for (const j of [vida([], { age: 7 }), vida(BASE, {}, 'depressão')]) { const F = j.filmeFicha(); assert.equal(F.so, true); assert.equal(F.crit.length, 0); assert.deepEqual([...F.notas], ['Com carinho, para quem ficou.']); }
  const F = vida(BASE).filmeFicha(); assert.equal(F.so, false); assert.ok(F.crit.length >= 2 && F.est >= 3 && F.est <= 5);
});

test('filme: a aparência acompanha a época, e jogo salvo antigo também funciona', () => {
  const j = jogo({ age: 5 }), p = j.personagem(); delete p.filme; assert.deepEqual(j.filLook(3), p.look); j.filmeGuarda(); p.age = 20; p.look = { ...p.look, hc: '#ff0000' }; j.filmeGuarda(); assert.notEqual(j.filLook(10).hc, '#ff0000'); assert.equal(j.filLook(30).hc, '#ff0000');
  for (let i = 0; i < 40; i++) { p.age++; p.look = { ...p.look, hc: '#0000' + (10 + i) }; j.filmeGuarda(); } assert.ok(p.filme.v.length <= 14); assert.equal(p.filme.v[0][0], 5);
});

test('filme: fim de vida oferece o filme, e vidas inteiras geram roteiros sem texto quebrado', () => {
  const j = jogo(); j.die('infarto'); assert.ok(j.Q[0].ch.some(c => /Ver o filme da vida/.test(c[0])));
  for (let s = 0; s < 6; s++) { const j = jogo({ age: 3, seed: sem(s), g: s % 2 ? 'F' : 'M' }), p = j.personagem(); p.nuc.calma = 99; for (let a = 0; a < 60 && p.vivo; a++) { p.s.sau = 90; j.ageUp(); let k = 0; while (j.Q.length && p.vivo && k++ < 60) { const q = j.Q.shift(), L = livres(q); if (L.length) L[(s + a + k) % L.length][1](); } j.fechar(); } if (p.vivo) j.die('infarto'); const F = j.filmeFicha(); assert.ok(F.planos.length >= 4 && F.planos.length <= 17); for (const t of [F.tit, F.pos.t, ...F.planos.map(m => m.t), ...F.el.flat(), ...F.crit.flat(), ...F.notas]) assert.doesNotMatch(String(t), RUIM); }
});
