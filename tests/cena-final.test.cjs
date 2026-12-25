const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// compila o jogo uma vez só; cada teste ganha um contexto novo
const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,Q,next,die,npcFamilia,CENA,SONS,DOENCAS,DROGAS,escolhaFimDeVida,carregar:p=>{P=migrate(p)}};
  }`);
const programa = new vm.Script(setup);

function jogo({ age = 40, g = 'M', seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({ children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {} });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  programa.runInNewContext(ctx);
  const api = ctx.api;
  api.carregar({ age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m: 0, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1 });
  return api;
}

const { CENA } = jogo();
const GERAIS = ['saude', 'saudeplano', 'crianca', 'cela'];
// varre o código atrás de todo texto que pode virar causa de morte
function causasDoCodigo() {
  const c = new Set(), pega = (re, pre) => { for (const m of script.matchAll(re)) c.add(pre(m[1].replace(/\{c\}/g, 'um amigo'), m.index)); };
  const linha = i => script.slice(0, i).split('\n').length, onde = n => script.slice(0, script.indexOf(n)).split('\n').length;
  pega(/\bdie\('([^']+)'\)/g, x => x); pega(/causaMorte='([^']+)';/g, x => x);
  const lista = (nome, pre) => { for (const m of script.matchAll(new RegExp('\\b' + nome + '\\(([^;]{3,260})', 'g'))) for (const s of m[1].matchAll(/'([a-zà-ú][^']{7,})'/g)) if (/^(n[oa]s?|num|numa|ao|por|durante|quando|defendendo|combatendo|em) /.test(s[1])) c.add(pre + s[1]); };
  lista('baleado', 'ferimentos '); lista('baleadoFarda', 'ferimentos em serviço, '); lista('feridoGuerra', 'ferimentos de guerra, '); lista('feridoInv', 'ferimentos da invasão alienígena, ');
  pega(/\bferir:'([^']+)'/g, x => 'ferimentos da invasão alienígena, ' + x); pega(/return fim\([^)]*,'([^']+)'\)/g, x => 'ferimentos da invasão alienígena, ' + x);
  const farda = onde('const evFarda=') , guerra = onde('EF_GUERRA='), seita = onde('EF_BAPH=');
  for (const m of script.matchAll(/\btiro:'([!?]*)([^']+)'/g)) { const l = linha(m.index), x = m[2].replace(/\{c\}/g, 'um amigo'); if (m[1] === '!!') { c.add(x); continue; }
    if (l > seita) c.add('ferimentos ' + x + ' ligados à seita de Baphomet'); else if (l > guerra) { c.add('ferimentos de guerra, ' + x); c.add('ferimentos em serviço, ' + x); } else if (l > farda) c.add('ferimentos em serviço, ' + x); else c.add('ferimentos ' + x); }
  for (const n of ['Operação Muralha', 'Operação Raio de Sol', 'Operação Cerco Total']) c.add('ferimentos em serviço, durante a ' + n);
  return [...c];
}

test('toda causa de morte do código tem uma cena própria, nunca a genérica', () => {
  const j = jogo(), causas = causasDoCodigo();
  // textos montados fora dos padrões da varredura
  causas.push('complicações da aids sem tratamento', 'exaustão e maus-tratos no trabalho forçado', 'maus-tratos e privação no cativeiro');
  for (const c of ['complicações da aids sem tratamento', 'exaustão e maus-tratos no trabalho forçado', 'maus-tratos e privação no cativeiro']) assert.ok(script.includes("'" + c + "'"), c);
  for (const d of Object.values(j.DOENCAS)) if (d.letal || d.letalSem) { causas.push('complicações de ' + d.n.toLowerCase()); causas.push('complicações da ' + d.n.toLowerCase() + ' sem tratamento'); }
  for (const d of Object.values(j.DROGAS)) causas.push('overdose de ' + d.n.toLowerCase());
  assert.ok(causas.length >= 110, 'só achou ' + causas.length);
  const usadas = new Set();
  for (const c of causas) { const k = j.CENA.chave(c); usadas.add(k); if (c !== 'problemas de saúde') assert.ok(!GERAIS.includes(k), c + ' caiu na cena genérica'); }
  console.log(causas.length + ' causas em ' + usadas.size + ' cenas');
  // nenhuma cena fica esquecida: as que faltam dependem da vida da pessoa
  const sobra = Object.keys(j.CENA.R).filter(k => !/^(?:sup|erm|ax|au|cy)/.test(k) /* conferidas em superpoderes, mundo-devastado, astronauta, automobilismo e cyberpinga */ && !usadas.has(k) && !GERAIS.includes(k));
  assert.deepEqual(sobra.filter(k => !['briga', 'moto', 'carro', 'pe', 'sono', 'varanda', 'praia', 'jardim', 'invcidade'].includes(k)), []);
});

test('causas conferidas uma a uma', () => {
  const j = jogo();
  for (const [c, k] of Object.entries({ 'complicações da depressão sem tratamento': 'depressao', 'complicações da avc': 'avc', 'overdose de cocaína': 'overdose', 'overdose de álcool': 'odalcool',
    'um atentado terrorista': 'terror', 'um atentado contra o regime': 'regime', 'confronto com o BOPE': 'bope', 'ferimentos num confronto com o BOPE': 'bope', 'ferimentos em serviço, numa emboscada': 'emboscadaguerra',
    'ferimentos numa emboscada de rivais': 'emboscada', 'ferimentos da invasão alienígena, numa emboscada dos invasores': 'invemboscada', 'ferimentos tentando fugir da ilha ligados à seita de Baphomet': 'ilhabarco',
    'num acidente suspeito de carro, ligado à Sociedade Aurora': 'aurora', 'maus-tratos e privação no cativeiro': 'cativeiro', 'ferimentos em serviço, no beco lateral': 'becofarda', 'ferimentos na fuga pelos becos': 'beco',
    'um confronto com a polícia durante um sequestro': 'sequestro', 'ferimentos de guerra, no fogo amigo': 'fogoamigo', 'ferimentos de guerra, por estilhaços de um foguete': 'foguete', 'ferimentos de guerra, por estilhaços de uma explosão': 'estilhacos',
    'complicações de uma mordida': 'fera', 'o ataque de uma leoa que criava em casa': 'fera', 'picada da naja que criava em casa': 'fera', 'ferimentos da invasão alienígena, numa armadilha dentro da nave': 'invarmadilha', 'ferimentos em serviço, numa reação a um assalto na folga': 'assalto', 'ferimentos em serviço, num salto noturno': 'salto', 'ferimentos numa perseguição pela estrada ligados à seita de Baphomet': 'seitaestrada', 'ferimentos numa tentativa de atentado': 'jurado', 'violência de uma facção rival, depois de uma fuga': 'fugarival' }))
    assert.equal(j.CENA.chave(c), k, c);
  const p = j.personagem(); assert.equal(j.CENA.chave('um acidente de trânsito'), 'pe'); p.bens.carro = 1; assert.equal(j.CENA.chave('um acidente de trânsito'), 'carro'); p.bens.moto = 1; assert.equal(j.CENA.chave('um acidente de trânsito'), 'moto');
  assert.equal(j.CENA.chave('problemas de saúde'), 'saude'); p.age = 8; assert.equal(j.CENA.chave('problemas de saúde'), 'crianca'); assert.equal(j.CENA.chave(undefined), 'crianca');
  const v = new Set(); for (let a = 68; a < 90; a++) { p.age = a; v.add(j.CENA.chave('causas naturais')); } assert.equal(v.size, 4);
});

test('todos os planos de todas as cenas desenham sem erro, em vidas bem diferentes', () => {
  const vidas = [{ age: 34, g: 'F' }, { age: 78, g: 'M' }, { age: 7, g: 'F' }];
  for (const [n, v] of vidas.entries()) {
    const j = jogo(v), p = j.personagem();
    if (n === 0) { p.par = j.npcFamilia('M', 36, 'Marido', 'Rui <Lima>'); p.fil = [j.npcFamilia('F', 9, 'Filha', 'Bia Lima')]; p.farda = { corp: 'bm', medalhas: [] }; }
    const antes = JSON.stringify(p), seq = p.sequencia;
    for (const k of Object.keys(j.CENA.R)) {
      const ps = j.CENA.planos(k, 'x'); assert.equal(ps.length, 4, k);
      for (const [i, pl] of ps.entries()) {
        const h = j.CENA.desenhar(pl), l = pl.leg('ferimentos em serviço, durante a Operação Lince');
        assert.ok(h.startsWith('<svg') && h.length > 800, k + i); assert.ok(!/undefined|NaN|\[object/.test(h + l), k + i + ' ' + ((h + l).match(/.{30}(undefined|NaN|\[object).{20}/) || [''])[0]);
        const ids = new Set([...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1])); for (const m of h.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) assert.ok(ids.has(m[1] || m[2]), k + i + ' sem ' + (m[1] || m[2]));
        assert.ok(l.length > 8 && l.length < 150, k + i + ': ' + l); if (pl.som) assert.equal(typeof j.SONS['cs_' + pl.som], 'function', pl.som);
      }
      assert.equal(typeof j.SONS['cs_trilha_' + j.CENA.R[k][1]], 'function', k);
    }
    assert.equal(p.sequencia, seq); assert.equal(JSON.stringify(p), antes, 'a cena não pode mudar a vida');
    assert.ok(j.CENA.epitafio().length > 8);
  }
});

test('cada cena tem título, legendas e último plano só dela', () => {
  const j = jogo(), t = new Set(), l = new Set(), R = j.CENA.R, ks = Object.keys(R);
  for (const k of ks) { t.add(R[k][0]); for (const p of j.CENA.planos(k).slice(0, 3)) l.add(p.leg('x')); }
  assert.equal(t.size, ks.length); assert.equal(l.size, ks.length * 3);
});

test('morrer continua abrindo o fim da vida, com a opção de rever a cena', () => {
  const j = jogo(); j.die('causas naturais');
  assert.equal(j.Q[0].t, 'Fim da vida'); assert.ok(j.Q[0].ch.some(c => c[0] === 'Rever a cena final')); assert.equal(j.CENA.aberta(), false);
  const o = j.Q[0].ch.find(c => c[0] === 'Rever a cena final'); j.Q.shift(); o[1](); assert.equal(j.Q[0].t, 'Fim da vida');
  assert.equal(j.CENA.passar(), false); // sem tela, a cena não trava o jogo
});
