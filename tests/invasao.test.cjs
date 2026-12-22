const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// compila o jogo uma vez só; cada teste ganha um contexto novo
const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,C,born,next,entrarFarda,naFarda,elegivelGuerra,iniciarGuerra,emGuerra,executarAcao,assumirFilho,ageUp,ACTS,CARR,renderSheet,infoEvento,explicarMorte,npcFamilia,die,occ,anoInvasao,chegadaInvasao,ehReservista,chanceReserva,invFront,invEmCurso,invAtiva,definirPapelInv,batalhaFinal,desfechoInv,resolverFinal,novoRadar,tiroRadar,distRadar,resultadoRadar,ACOES_INV,EVENTOS_INV,FUNCOES_INV,ESPECIES_INV,renderInvasao,renderFarda,renderPS,domInv,novaInvasao,herdarInvasao,permitidoNaInvasao,chanceVitoria,entrarFrente};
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

const limpa = j => { j.Q.length = 0; j.next(); };
// responde às caixas da fila com a opção escolhida (e sai dos minigames)
const responde = (j, esc = () => 0) => { let n = 0; while (j.Q.length && n++ < 60 && j.personagem().vivo) { const c = j.Q.shift(); if (!c.ch.length) continue; const ops = c.ch.filter(o => !(typeof o[2] === 'function' && o[2]())); ops[esc(ops.length) % ops.length][1](); } };

test('invasão: militar vai direto para a linha de frente e a guerra comum acaba', () => {
  for (const [c, t] of [['eb', 'praca'], ['mb', 'praca'], ['fab', 'oficial'], ['pm', 'praca'], ['bm', 'praca']]) {
    const j = jogo({ age: 28 }); const p = j.personagem(); j.entrarFarda(c, t); p.farda.posto = 2; p.farda.merito = 80;
    if (c === 'eb') { j.iniciarGuerra('leste', 'linha'); assert.ok(j.emGuerra()); }
    limpa(j); j.chegadaInvasao(); assert.ok(!j.emGuerra() && j.invAtiva());
    assert.match(j.Q[1].t, /linha de frente/); responde(j);
    assert.ok(j.invFront(), c); assert.ok(p.inv.eu.funcao && !p.inv.eu.convocado); assert.ok(!j.elegivelGuerra());
    assert.ok(!j.permitidoNaInvasao('amigo')); assert.match(j.occ(), /linha de frente/i);
    assert.match(j.renderFarda(), /Força dos invasores/);
  }
});

test('invasão: só reservista pode ser convocado', () => {
  const r = jogo({ age: 26, g: 'M' }); r.personagem().farda.alistado = true; assert.ok(r.ehReservista());
  r.chegadaInvasao(); assert.ok(r.chanceReserva() > 0.2);
  const m = jogo({ age: 26, g: 'F' }); m.personagem().farda.alistado = true; assert.ok(!m.ehReservista()); m.chegadaInvasao(); assert.equal(m.chanceReserva(), 0);
  m.personagem().farda.flags.ultima = { corp: 'eb', posto: 'Cabo', anos: 3 }; assert.ok(m.ehReservista());
  const n = jogo({ age: 26 }); n.personagem().farda.alistado = true; n.personagem().nanismo = true; assert.ok(!n.ehReservista());
  for (const age of [15, 60]) { const v = jogo({ age }); v.personagem().farda.alistado = true; v.chegadaInvasao(); assert.equal(v.chanceReserva(), 0); }
  let conv = 0, tot = 60;
  for (let s = 0; s < tot; s++) { const j = jogo({ age: 26, seed: s * 7919 + 3 }); j.personagem().farda.alistado = true; j.chegadaInvasao(); if (j.Q.some(q => /reserva/.test(q.t))) conv++; }
  assert.ok(conv > 5 && conv < 50, 'convocados: ' + conv);
});

test('invasão: a guerra inteira termina para civis, militares e crianças', () => {
  const fins = {};
  for (let s = 0; s < 90; s++) {
    const age = [6, 24, 40][s % 3]; const j = jogo({ age, seed: s * 104729 + 11 }); const p = j.personagem();
    if (s % 3 === 2) { j.entrarFarda('eb', 'praca'); p.farda.posto = 2; } else p.farda.alistado = age === 24;
    j.chegadaInvasao(); let k = s; const esc = n => (k = (k * 31 + 7) % 1009) % n; responde(j, esc);
    let a = 0;
    while (p.vivo && j.invEmCurso() && a++ < 80) {
      p.s.sau = Math.max(p.s.sau, 60); p.age++; j.anoInvasao(); responde(j, esc); j.renderInvasao();
      for (const v of [...Object.values(p.inv.mundo), p.inv.forca, p.inv.tec, p.inv.uniao, p.inv.intel, p.inv.contato]) assert.ok(v >= 0 && v <= 100);
    }
    assert.ok(!p.vivo || p.inv.desfecho, 'guerra sem fim');
    const f = p.vivo ? p.inv.desfecho + (p.inv.hist.some(h => h.tipo === 'Ocupação') ? '+ocup' : '') : 'morte'; fins[f] = (fins[f] || 0) + 1;
    if (p.vivo) for (let i = 0; i < 7; i++) { p.age++; j.anoInvasao(); responde(j, esc); }
  }
  console.log('desfechos', JSON.stringify(fins)); assert.ok(fins.vitoria > 20);
});

test('invasão: todos os eventos, ações e funções respondem', () => {
  const base = jogo();
  for (const ev of base.EVENTOS_INV) for (let i = 0; i < ev.ch.length; i++) for (let s = 0; s < 3; s++) {
    const j = jogo({ age: 30, seed: s * 97 + i }); j.chegadaInvasao(); limpa(j); j.entrarFrente(true); limpa(j);
    const r = [].concat(j.EVENTOS_INV.find(x => x.id === ev.id).ch[i][1]()); assert.ok(r[0].length > 10, ev.id); assert.equal(j.infoEvento(ev.t, ev.x).cat, 'invasao');
  }
  for (const papel of ['front', 'civil', 'resist']) for (const age of papel === 'civil' ? [5, 12, 30] : [30]) for (const a of base.ACOES_INV) {
    const j = jogo({ age, seed: 5 }); const p = j.personagem(); p.caixaCent = 9000000; p.s.int = 80; j.chegadaInvasao(); limpa(j);
    if (papel === 'front') { j.entrarFrente(true); limpa(j); } else p.inv.eu.papel = papel;
    const x = j.ACOES_INV.find(y => y.k === a.k); if (!x.ok()) { assert.equal(j.executarAcao('inv:' + a.k), false); continue; }
    assert.equal(j.executarAcao('inv:' + a.k), true, papel + a.k); responde(j);
  }
});

test('invasão: Radar mostra a distância certa e acaba', () => {
  const j = jogo();
  for (let s = 0; s < 20; s++) {
    const r = j.novoRadar(3, 11); assert.equal(new Set(r.naves).size, 3);
    const vazio = [...Array(36).keys()].find(i => !r.naves.includes(i)); const d = j.tiroRadar(r, vazio);
    assert.equal(d, Math.min(...r.naves.map(n => j.distRadar(n, vazio)))); assert.equal(j.tiroRadar(r, vazio), null);
    for (const n of r.naves) j.tiroRadar(r, n); assert.equal(r.fim, 'limpo');
  }
  const r = j.novoRadar(3, 2); const livres = [...Array(36).keys()].filter(i => !r.naves.includes(i)); j.tiroRadar(r, livres[0]); j.tiroRadar(r, livres[1]); assert.equal(r.fim, 'acabou');
});

test('invasão: sempre sorteada na criação, saves antigos, filho e causa da morte', () => {
  const j = jogo({ age: 40 });
  for (const v of ['sim', 'nao', '']) { j.C.invasao = v; j.born(); assert.equal(j.personagem().inv.nunca, false); assert.equal(j.personagem().inv.prev, 0); }
  assert.ok(!/id="qinv"|id="qnan"/.test(html));
  const k = jogo({ age: 60 }), p = k.personagem(), f = k.npcFamilia('F', 20, 'Filha', 'Bia Souza'); p.fil.push(f);
  k.chegadaInvasao(); limpa(k); p.inv.eu.civis = 50; k.die('ferimentos da invasão alienígena, na batalha final');
  assert.match(p.morte.porque, /guerra da Terra/); limpa(k); k.assumirFilho(f.id);
  const n = k.personagem(); assert.ok(n.inv.ativa && n.inv.eu.papel === 'civil' && n.inv.eu.civis === 0);
});
