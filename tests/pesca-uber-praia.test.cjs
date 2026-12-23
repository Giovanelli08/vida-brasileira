const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 54, g = 'M', m = 90000, cid = 'Salvador', uf = 'Bahia', reg = 'NE', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,ageUp,ACTS,occ,year,infoEvento,executarAcao,executarBico,adquirirBem,mudarEstado,escolherEstado,REG,
      PK_ESP,PK_LOCAIS,PK_ISCAS,PK_VARAS,PK_LINHAS,pkLocais,pkBloqueio,pkSortear,pkForca,pkBriga,pkPasso,pkRobo,pkRegra,pkRegistrar,pkDestino,pkNovaSaida,pkComecar,pkFeitas,pkNv,pkE,abrirPesca,
      UBEV,UB_HORA,ubBloq,ubIniciar,ubTurno,ubLanche,ubEvento,ubSorteia,ubRenda,ubNota,ubPunir,anoUber,bcOps,
      PRAIAS,LITORAL,AMB_PROD,AMB_EV,AMB_GRINGO,temPraia,ambBloq,ambDia,ambCliente,ambE,anoAmb,ambRenda,renderBicos,
      folha:(k,a)=>{sheet=k;if(a)carreiraAba=a;renderSheet();return $('acts').innerHTML},aba:x=>{bicoAba=x},fechar:()=>{open=false;Q.length=0}};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math, setTimeout: () => 0, clearTimeout() {} };
  vm.runInNewContext(setup, ctx);
  const j = ctx.api;
  j.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid, uf, reg, cor: 'Parda', cls: 1, seed,
    s: { fel: 80, sau: 90, int: 70, apa: 60 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  j.personagem().ultimoRelatorio = {};
  return j;
}
const livres = q => q.ch.filter(c => !(typeof c[2] === 'function' ? c[2]() : c[2]));
const roda = (j, esc = () => 0, max = 120) => { let n = 0; const vistos = []; while (j.Q.length && n++ < max) { const q = j.Q.shift(), L = livres(q); vistos.push(q.t); assert.ok(L.length, 'sem saída: ' + q.t); L[Math.min(L.length - 1, esc(q, L))][1](); } assert.ok(n < max, 'fila sem fim'); return vistos; };
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('pesca: espécies, lugares e iscas são coerentes', () => {
  const j = jogo();
  for (const [k, l] of Object.entries(j.PK_LOCAIS)) for (const e of l.esp) assert.ok(j.PK_ESP[e], k + ': ' + e);
  const usados = new Set(Object.values(j.PK_LOCAIS).flatMap(l => [...l.esp]));
  for (const [k, s] of Object.entries(j.PK_ESP)) {
    assert.ok(usados.has(k), k + ' não aparece em lugar nenhum');
    assert.ok(s.b > s.a && s.dif >= 1 && s.dif <= 10 && s.isc.length, k);
    for (const i of s.isc) assert.ok(j.PK_ISCAS[i], k + ': isca ' + i);
    assert.match(s.c1 + s.c2, /^(#[0-9a-f]{6}){2}$/);
  }
  assert.ok(Object.keys(j.PK_ESP).length >= 50);
});

test('pesca: a briga segue o equipamento, e todo peixe é vencível', () => {
  const j = jogo(), taxa = (k, f, v, l, nv, hab) => { let w = 0; for (let i = 0; i < 60; i++) if (j.pkRobo(j.pkBriga(18, j.pkForca({ k, f }, v, l, nv), !!j.PK_ESP[k].salto), sorte(i * 77 + 5), hab) === 'ok') w++; return w / 60; };
  assert.ok(taxa('tilapia', .4, 0, 0, 1, .5) > .9, 'tilápia com bambu');
  assert.ok(taxa('marlim', .7, 0, 0, 1, .5) < .3, 'marlim com bambu tem de arrebentar');
  for (const k of Object.keys(j.PK_ESP)) assert.ok(taxa(k, .6, 3, 2, 8, .9) > .7, k + ' com o melhor equipamento');
  // puxar sem parar arrebenta a linha com peixe forte; não puxar perde o peixe
  const s = j.pkBriga(18, 1.4, false), r = sorte(9); let n = 0; while (!s.fim && n++ < 9000) j.pkPasso(s, .05, true, 0, r); assert.equal(s.fim, 'quebrou');
  const t = j.pkBriga(18, .3, false); n = 0; while (!t.fim && n++ < 9000) j.pkPasso(t, .05, false, 0, r); assert.notEqual(t.fim, 'ok');
});

test('pesca: regras de proteção, venda e fiscalização', () => {
  const j = jogo(), sai = (loc, mes) => ({ ...j.pkNovaSaida(loc, 'minhoca', 5, null, false), mes });
  assert.equal(j.pkRegra({ k: 'mero', kg: 60, f: .3 }, sai('altomar', 6))[0], 'proibido');
  assert.equal(j.pkRegra({ k: 'dourado', kg: 12, f: .5 }, sai('pantanal', 12))[0], 'defeso');
  assert.equal(j.pkRegra({ k: 'dourado', kg: 12, f: .5 }, sai('pantanal', 6))[0], '');
  assert.equal(j.pkRegra({ k: 'robalo', kg: .8, f: 0 }, sai('mangue', 6))[0], 'pequeno');
  assert.equal(j.pkRegra({ k: 'tambaqui', kg: 1.6, f: 0 }, sai('pesqueiro', 12))[0], '');
  const s = sai('pesqueiro', 6), p = { k: 'tambaqui', kg: 10, f: .4 }, x = j.pkRegistrar(p, s); assert.equal(x.novo, true); assert.equal(j.pkRegistrar({ ...p, kg: 12 }, s).rec, true);
  j.pkDestino(p, s, 'vender'); assert.equal(s.venda, 220);
});

test('pesca: idade, distância, limite por ano e viagem', () => {
  const j = jogo({ age: 6, m: 0 });
  assert.ok(j.pkLocais().every(l => l.k !== 'costao' || j.pkBloqueio(l)));
  assert.equal(j.pkBloqueio(j.pkLocais().find(l => l.k === 'pesqueiro')), '');
  assert.match(j.pkBloqueio(j.pkLocais().find(l => l.k === 'amazonia')), /18 anos/);
  for (let i = 0; i < 5; i++) { j.pkComecar('praia', 'camarao', 5, null, false, true); roda(j); }
  assert.equal(j.pkFeitas(), 5); assert.equal(j.abrirPesca(), false);
  assert.ok(j.personagem().vivo);
  const a = jogo({ age: 30 }); const antes = a.personagem().m; a.pkComecar('amazonia', 'peixinho', 5, null, false, true); assert.ok(a.personagem().livro.some(x => x.valorCent <= -400000), 'a viagem custa'); assert.ok(antes);
  a.fechar(); a.pkComecar('praia', 'camarao', 5, null, true, true); assert.ok(a.personagem().pesca.hist.some(h => h.torneio >= 1));
});

test('uber: mais de 60 eventos, textos completos e efeitos conhecidos', () => {
  const j = jogo(), EF = new Set(['m', 'st', 'f', 's', 'i', 'a', 'k', 'seg', 'x']);
  assert.ok(j.UBEV.length >= 60); assert.equal(new Set(j.UBEV.map(e => e[0])).size, j.UBEV.length);
  const todos = [...j.UBEV.map(e => [e[0], e[5], e]), ...j.AMB_EV.map(e => ['praia ' + e[0], (j.ambE(), e[3]()), e])];
  for (const [id, ops, e] of todos) {
    assert.ok(ops.length >= 2, id);
    if (!id.startsWith('praia')) { assert.ok(['b', 'r', 'n'].includes(e[1]) && ['M', 'F'].includes(e[2]), id); for (const h of (e[6]?.h || '').split(' ').filter(Boolean)) assert.ok(j.UB_HORA[h], id + ': ' + h); }
    for (const o of ops) { assert.ok(o.length === 3 || o.length === 6, id + ': ' + o[0]); for (const k of [...Object.keys(o[1]), ...Object.keys(o[4] || {})]) assert.ok(EF.has(k), id + ': ' + k); if (o.length === 6) assert.ok(o[3] > 0 && o[3] < 1, id); }
    assert.ok(ops.some(o => !(o[1].m < 0)), id + ': precisa de uma saída sem custo');
  }
  for (const h of Object.keys(j.UB_HORA)) assert.ok(j.UBEV.filter(e => !e[6]?.h || e[6].h.split(' ').includes(h)).length > 30, h);
});

test('uber: exige 18 anos e ficha limpa; semana de trabalho completa', () => {
  assert.match(jogo({ age: 17 }).ubBloq(), /18/);
  const j = jogo(); assert.equal(j.ubIniciar(), true); let q = j.Q.shift(); assert.equal(q.ch[0][2](), true, 'sem carro próprio'); q.ch[1][1]();
  const p = j.personagem(); assert.equal(p.uber.ativo, true); assert.equal(p.uber.carro, 'alugado');
  j.fechar(); assert.equal(j.ubTurno('noite'), true); const v = roda(j, (q, L) => /Corrida \d/.test(q.t) ? 0 : p.rng21 % L.length);
  assert.equal(v.filter(t => /Corrida \d/.test(t)).length, 3); assert.equal(v.length, 7); assert.match(v.at(-1), /Fim da semana/);
  assert.ok(v.every(t => t.startsWith('Uber · '))); assert.equal(j.infoEvento(v[0], '').tag, 'Uber'); assert.ok(p.uber.viagens > 20);
  for (let i = 0; i < 5; i++) { j.fechar(); assert.equal(j.ubTurno('tarde'), true); roda(j, (q, L) => /Corrida 1/.test(q.t) ? L.length - 1 : 0); }
  j.fechar(); assert.equal(j.ubTurno('tarde'), false);
  const t = p.uber; t.nota = 4.2; assert.match(j.ubPunir(), /desativou/); assert.equal(t.ativo, false); assert.match(j.ubBloq(), /bloqueada/);
});

test('uber: o passageiro entra com um lanche, e dá para roubar', () => {
  let ok = 0, ruim = 0;
  for (let s = 1; s < 40; s++) {
    const j = jogo({ seed: s * 31 }); j.personagem().uber = { nota: 4.9, av: 20, viagens: 100, lanches: 0, vistos: [], hist: [], ativo: true, carro: 'alugado', reg: 'bico', cat: 'x', ganho: 0 };
    j.ubLanche({}); const q = j.Q.shift(); assert.match(q.t, /lanche/i); assert.ok(q.ch.some(c => /Roubar o lanche inteiro/.test(c[0]))); assert.ok(!/@|\{/.test(q.x + q.ch.map(c => c[0]).join()));
    const r = q.ch.find(c => /inteiro/.test(c[0]))[1](); assert.ok(!/undefined|@/.test(r[0])); if (j.personagem().uber.lanches) ok++; else { ruim++; assert.equal(j.personagem().uber.adv, 1); }
  }
  assert.ok(ok > 5 && ruim > 5);
});

test('uber: renda do ano por ritmo e nota', () => {
  const j = jogo({ extra: { uber: { nota: 4.9, av: 60, viagens: 100, lanches: 0, vistos: [], hist: [], ativo: true, carro: 'alugado', reg: 'integral', cat: 'x', ganho: 0 } } }), p = j.personagem();
  const cheio = j.ubRenda(1).liq; assert.ok(cheio > 1200 && cheio < 5500, 'integral ' + cheio); p.uber.reg = 'bico'; const bico = j.ubRenda(1).liq; assert.ok(bico > -300 && bico < cheio, 'bico ' + bico);
  p.uber.reg = 'integral'; assert.equal(j.occ(), 'Motorista de Uber'); const antes = p.m, d = p.diasContribuicao || 0; j.anoUber(); assert.ok(p.m > antes); assert.ok(p.diasContribuicao > d);
});

test('praia: só onde tem praia e a partir dos 7 anos', () => {
  assert.match(jogo({ age: 6 }).ambBloq(), /7 anos/); assert.equal(jogo({ age: 7 }).ambBloq(), '');
  for (const [cid, uf, reg] of [['São Paulo', 'São Paulo', 'SE'], ['Brasília', 'Distrito Federal', 'CO'], ['Belo Horizonte', 'Minas Gerais', 'SE'], ['Teresina', 'Piauí', 'NE'], ['interior de Bahia', 'Bahia', 'NE']]) assert.match(jogo({ cid, uf, reg }).ambBloq(), /não tem praia/, cid);
  const s = jogo({ cid: 'São Paulo', uf: 'São Paulo', reg: 'SE' }); assert.match(s.mudarEstado('SE', 0, 'Santos')[0], /em Santos/); assert.equal(s.personagem().cid, 'Santos'); assert.equal(s.ambBloq(), '');
  const c = Object.values(s.REG).flatMap(r => [...r.uf]); for (const [uf, cid] of Object.entries(s.LITORAL)) { assert.ok(c.some(u => u[0] === uf), uf); assert.ok(s.PRAIAS[cid]?.length, cid); }
});

test('praia: criança vende um dia inteiro e produtos respeitam a idade', () => {
  const j = jogo({ age: 7, m: 0 }), p = j.personagem(); assert.equal(j.ambDia('caipi'), false); assert.equal(j.ambDia('queijo'), false);
  assert.equal(j.ambDia('picole'), true); const v = roda(j); assert.ok(v.length >= 8 && v.every(t => t.startsWith('Praia · '))); assert.ok(p.m > 0); assert.ok(p.amb.ganho > 0);
  assert.match(j.folha('c', 'bico'), /Picolé/); assert.doesNotMatch(j.folha('c', 'bico'), /Caipirinha|Uber/);
});

test('praia: gringo aparece e paga mais caro', () => {
  let br = 0, gr = 0;
  for (let s = 1; s < 60; s++) {
    const j = jogo({ seed: s * 13, cid: 'Rio de Janeiro', uf: 'Rio de Janeiro', reg: 'SE' }), e = j.ambE(), sess = { prod: 'coco', est: 40, ini: 40, tot: 0, vend: 0, gr: 0, cl: 1, praia: 'Copacabana' };
    j.ambCliente(sess); const q = j.Q.shift(); if (!/Gringo/.test(q.t)) { br++; continue; } gr++;
    const preco = i => +q.ch[i][0].match(/R\$\s?([\d.,]+)/)[1].replace(/\./g, '').replace(',', '.'); assert.ok(preco(1) > preco(0) * 1.8 && preco(2) > preco(1), 'preço de gringo'); assert.ok(e);
  }
  assert.ok(gr > 10 && br > 10, `${gr} gringos, ${br} brasileiros`);
});

test('praia: evolução, licença, renda e perda do ponto ao mudar', () => {
  const j = jogo({ m: 300000 }), p = j.personagem(); assert.equal(j.executarBico('bico:pr:eq'), true); assert.equal(j.executarBico('bico:pr:eq'), true); assert.equal(j.executarBico('bico:pr:eq'), false, 'sem licença');
  assert.equal(j.executarBico('bico:pr:lic'), true); assert.equal(j.executarBico('bico:pr:eq'), true); assert.equal(j.executarBico('bico:pr:eq'), true); assert.equal(p.amb.eq, 4); assert.ok(j.ambRenda() > 50000);
  j.anoAmb(); p.cid = 'Brasília'; j.anoAmb(); assert.equal(p.amb.eq, 2);
});

test('muitas vidas com bicos e pesca não travam nem deixam texto quebrado', () => {
  for (let s = 1; s <= 5; s++) {
    const j = jogo({ seed: s * 997, age: 18, g: s % 2 ? 'F' : 'M' }); j.personagem().uber = { nota: 5, av: 6, viagens: 0, lanches: 0, vistos: [], hist: [], ativo: true, carro: 'alugado', reg: 'meio', cat: 'x', ganho: 0, desde: 2020 };
    let n = 0; const olha = q => { if (/^(Uber|Praia|Pesca) ·/.test(q.t)) assert.doesNotMatch(q.x + ' ' + q.ch.map(c => c[0]).join(' '), /undefined|NaN|\{p\}|@/, q.t); };
    for (let a = 0; a < 6 && j.personagem()?.vivo; a++) {
      for (const f of [() => j.ubTurno('madrugada'), () => j.ambDia('coco'), () => j.pkComecar('mangue', 'camarao', 5, null, false, true)]) { j.fechar(); if (!j.personagem()?.vivo || j.personagem().prisao?.restantes) break; f(); let k = 0; while (j.Q.length && k++ < 80) { const q = j.Q.shift(); if (!q.ch?.length) continue; olha(q); const L = livres(q); const r = L[(n++ * 7) % L.length][1](); if (Array.isArray(r) && /^(Uber|Praia|Pesca) ·/.test(q.t)) assert.doesNotMatch(String(r[0]), /undefined|NaN|\{p\}|@/, q.t); } }
      j.fechar(); if (j.personagem()?.vivo) j.ageUp(); let k = 0; while (j.Q.length && j.personagem()?.vivo && k++ < 200) { const q = j.Q.shift(); if (q.ch?.length) (livres(q)[0] || q.ch[0])[1](); }
    }
    assert.ok(n > 30, `vida ${s}: ${n} escolhas, vivo ${j.personagem()?.vivo}, idade ${j.personagem()?.age}, preso ${j.personagem()?.prisao?.restantes}, cativeiro ${!!j.personagem()?.cativeiro}`);
  }
});
