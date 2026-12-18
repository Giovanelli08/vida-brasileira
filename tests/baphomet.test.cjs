const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 11, g = 'F', extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,patrimonio,estaPreso,explicarMorte,die,
      BAPH_EV,SOC_EV,BAPH_FINS,SOC_FINS,EF_BAPH,EF_SOC,novaBaph,novaSociedade,anoBaph,anoSociedade,ofertaRebanho,ofertaSociedade,elegivelSociedade,
      rodarBaph,encerrarBaph,encerrarSociedade,ferirSeita,migrate,baphCab,baphFase};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m: 5000000, pais: [{ n: 'Mae Souza', a: 60, g: 'F', cor: 'Parda', rel: 70, vivo: true, papel: 'Mãe' }], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  return api;
}

// Joga os anos de uma história: a cada ano chama o gancho e responde às janelas com a política dada.
function jogar(j, gancho, escolher, anos = 60) {
  const p = j.personagem();
  const rotulos = [];
  for (let i = 0; i < anos && p.vivo; i++) {
    p.age++;
    if (p.prisao.restantes > 0) p.prisao.restantes = 0;
    j.Q.length = 0;
    j[gancho]();
    let guarda = 0;
    while (j.Q.length && p.vivo && guarda++ < 10) {
      const q = j.Q.shift();
      const livres = q.ch.map((c, k) => [c, k]).filter(([c]) => !(typeof c[2] === 'function' ? c[2]() : c[2]));
      if (!livres.length) continue;
      const k = escolher(q, livres.map(([c]) => c[0]), p);
      const [c] = livres[Math.min(k, livres.length - 1)];
      rotulos.push(c[0]);
      c[1]();
      if (p.s.sau < 40) p.s.sau = 90;
    }
    j.Q.length = 0;
  }
  return rotulos;
}
// Política que prefere, na ordem, as opções cujo rótulo bate com cada expressão.
const preferir = (...res) => (q, rot) => { for (const r of res) { const k = rot.findIndex(x => r.test(x)); if (k >= 0) return k; } return 0; };
// Sorteio próprio, independente do sorteio do jogo
const aleatorio = (semente) => { let s = semente; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

const textosDe = (j, ev) => {
  const s = [ev.t];
  const amostraB = Object.assign(j.novaBaph(), { provas: 3, via: 'denuncia', cumplice: true });
  const amostraS = Object.assign(j.novaSociedade(), { seguro: 1 });
  const x = typeof ev.x === 'function' ? ev.x(amostraB) : ev.x;
  s.push(x);
  const ops = typeof ev.ops === 'function' ? ev.ops(ev.rotulo === 'soc' ? amostraS : amostraB) : ev.ops;
  for (const o of ops) { s.push(o[0]); if (o[2]) s.push(o[2]); if (o[5]) s.push(o[5]); }
  return s;
};

test('a storyline existe: dezenas de eventos nos dois ramos, com vários finais', () => {
  const j = jogo();
  assert.ok(j.BAPH_EV.length >= 25, 'eventos da seita: ' + j.BAPH_EV.length);
  assert.ok(j.SOC_EV.length >= 12, 'eventos da sociedade: ' + j.SOC_EV.length);
  assert.ok(Object.keys(j.BAPH_FINS).length >= 8);
  assert.ok(Object.keys(j.SOC_FINS).length >= 7);
  const fases = new Set(j.BAPH_EV.map(e => e.fase));
  for (const f of ['sinais', 'investigacao', 'dormente', 'procura', 'ilha', 'infiltracao', 'esquema', 'confronto']) assert.ok(fases.has(f), f);
});

test('nenhuma criança entra na trama: a seita rouba e leva cabras', () => {
  const j = jogo();
  const proibido = /crian[cç]|menin[oa]|beb[eê]|infan|garot[oa]|pequen[oa]s? vítima|sacrif[ií]cio humano|filhinh|\bfilhos?\b|\bfilhas?\b|adolescente/i;
  for (const [lista, rotulo] of [[j.BAPH_EV, 'baph'], [j.SOC_EV, 'soc']]) {
    for (const ev of lista) {
      ev.rotulo = rotulo;
      for (const t of textosDe(j, ev)) assert.doesNotMatch(String(t), proibido, ev.id + ': ' + t);
    }
  }
  for (const f of [...Object.values(j.BAPH_FINS), ...Object.values(j.SOC_FINS)]) assert.doesNotMatch(f.log, proibido);
  const todos = j.BAPH_EV.map(e => (typeof e.x === 'function' ? '' : e.x)).join(' ');
  assert.match(todos, /cabras?/i);
});

test('todos os efeitos usados nos eventos existem nos mapas de efeitos', () => {
  const j = jogo();
  for (const [lista, mapa, rotulo] of [[j.BAPH_EV, j.EF_BAPH, 'baph'], [j.SOC_EV, j.EF_SOC, 'soc']]) {
    for (const ev of lista) {
      const ops = typeof ev.ops === 'function' ? ev.ops(rotulo === 'soc' ? Object.assign(j.novaSociedade(), { seguro: 1 }) : Object.assign(j.novaBaph(), { provas: 2 })) : ev.ops;
      assert.ok(ops.length >= 2, ev.id + ' precisa de escolhas');
      for (const o of ops) for (const ef of [o[1], o[4]]) for (const k of Object.keys(ef || {})) {
        assert.ok(k === '$' || k === 'tiro' || mapa[k], `${ev.id}: efeito desconhecido ${k}`);
        if (k === 'fim') assert.ok((rotulo === 'soc' ? j.SOC_FINS : j.BAPH_FINS)[ef[k]], `${ev.id}: final inexistente ${ef[k]}`);
      }
    }
  }
});

test('o personagem ganha o rebanho de cabras por compra, e dono de fazenda já tem um', () => {
  const j = jogo({ age: 30, g: 'M' });
  const p = j.personagem();
  assert.equal(p.baph, null);
  p.flags.rebanhoTentativas = 0;
  let oferta = null;
  for (let i = 0; i < 400 && !oferta; i++) { j.Q.length = 0; p.age = 25 + (i % 25); if (j.ofertaRebanho()) oferta = j.Q[0]; }
  assert.ok(oferta, 'a oferta aparece com o tempo');
  assert.match(oferta.x, /cabras/);
  const antes = p.m;
  oferta.ch[0][1]();
  assert.equal(p.baph.cabras, 10);
  assert.ok(p.m < antes);
  assert.equal(p.baph.fase, 'rebanho');
  // quem recusa só recebe outra chance depois de seis anos, e no máximo três vezes
  const k = jogo({ age: 30 }), q = k.personagem();
  q.flags.rebanhoRecusado = k.year();
  for (let i = 0; i < 200; i++) assert.equal(k.ofertaRebanho(), false);
  // fazendeiro já nasce com rebanho
  const f = jogo({ age: 35, extra: { luxo: [{ id: 'fazenda', uid: 'x', valorCent: 1 }] } });
  f.ofertaRebanho();
  assert.ok(f.personagem().baph.cabras >= 18);
});

test('história longa: sem escolher procurar, a ilha nunca é descoberta', () => {
  const j = jogo({ age: 28, seed: 5 });
  const p = j.personagem();
  p.baph = j.novaBaph(12);
  const rot = jogar(j, 'anoBaph', preferir(/Largar isso|Fingir normalidade|Deixar a história|Ignorar|Fingir que está|Agradecer o aviso/), 70);
  const b = p.baph;
  assert.equal(b.ilha, false, 'sem procurar, sem ilha');
  assert.ok(!rot.some(r => /ilha dos bodes|desembarque/i.test(r)));
  assert.ok(b.feitos.includes('porto') || b.feitos.includes('sumiu') || b.feitos.length >= 3);
  assert.ok(!b.feitos.includes('desembarque'));
  assert.ok(b.roubadas > 3, 'as cabras sumiram pelo caminho');
});

test('história longa: quem escolhe procurar chega à ilha, infiltra-se e enfrenta a seita', () => {
  const j = jogo({ age: 27, seed: 21 });
  const p = j.personagem();
  p.baph = j.novaBaph(14);
  const fases = new Set();
  const anos = [];
  const base = preferir(/Decidir ir atrás|Contratar um barqueiro|Pagar um investigador|Dar entrevista|Registrar o boletim|Mostrar tudo à repórter|Se infiltrar|Dizer que quer a|Entregar uma das suas|Levar a carga|Gravar a conversa|Pedir licença|Entregar o dossiê|Seguir as pegadas|Tirar fotos de longe|Estudar tudo/);
  const escolher = (q, rot, pp) => { fases.add(pp.baph.fase); return base(q, rot); };
  jogar(j, 'anoBaph', escolher, 80);
  const b = p.baph;
  for (const f of ['sinais', 'investigacao', 'ilha', 'infiltracao', 'confronto']) assert.ok(fases.has(f), 'passou por ' + f + ' ' + [...fases]);
  assert.equal(b.ilha, true);
  assert.equal(b.infil, true);
  assert.ok(b.provas >= 3);
  const anosTotais = b.fimAno ? b.fimAno - b.inicio : 80;
  assert.ok(anosTotais >= 12, 'ritmo lento: ' + anosTotais + ' anos');
  assert.ok(b.fim || !p.vivo, 'a história terminou');
});

test('ritmo: no máximo um evento da seita por ano, com intervalo entre eles', () => {
  const j = jogo({ age: 25, seed: 8 });
  const p = j.personagem();
  p.baph = j.novaBaph(10);
  p.baph.proximo = j.year();
  const anosComEvento = [];
  for (let i = 0; i < 25; i++) {
    p.age++; j.Q.length = 0; const n = p.baph.feitos.length;
    j.anoBaph();
    if (j.Q.length > 1) assert.fail('mais de uma janela no mesmo ano');
    if (p.baph.feitos.length > n) anosComEvento.push(j.year());
    j.Q.length = 0;
  }
  for (let i = 1; i < anosComEvento.length; i++) assert.ok(anosComEvento[i] - anosComEvento[i - 1] >= 1);
  assert.ok(anosComEvento.length <= 14, 'eventos em 25 anos: ' + anosComEvento.length);
});

test('as cabras somem com os eventos e o rebanho rende leite e queijo', () => {
  const j = jogo({ age: 30, seed: 3 });
  const p = j.personagem();
  p.baph = j.novaBaph(20);
  const ev = j.BAPH_EV.find(e => e.id === 'sumiu');
  j.Q.length = 0;
  j.rodarBaph(ev);
  assert.ok(p.baph.cabras < 20, 'perdeu cabras: ' + p.baph.cabras);
  assert.ok(p.baph.roubadas >= 2);
  assert.match(j.Q[0].t, /^Aos \d+ anos — /);
  const dinheiro = p.m;
  p.baph.fase = 'fim';
  j.anoBaph();
  assert.ok(p.m > dinheiro, 'o rebanho rende dinheiro todo ano');
});

test('vários finais acontecem, entre eles a morte', () => {
  const finais = new Set();
  let mortes = 0;
  for (let seed = 1; seed <= 160; seed++) {
    const j = jogo({ age: 27, seed });
    const p = j.personagem();
    p.baph = j.novaBaph(12);
    const sorte = aleatorio(seed * 7919);
    jogar(j, 'anoBaph', (q, rot) => (sorte() < .55 ? 0 : Math.floor(sorte() * rot.length)), 70);
    if (p.baph.fim) finais.add(p.baph.fim);
    if (!p.vivo) { mortes++; assert.match(p.morte.causa, /Baphomet/); assert.match(p.morte.porque, /seita|ilha|traficantes/); }
  }
  assert.ok(finais.size >= 5, 'finais: ' + [...finais]);
  assert.ok(mortes >= 1, 'houve morte em algum caminho');
});

test('final heroico, de imprensa e de cadeia mexem com fama, dinheiro e liberdade', () => {
  const j = jogo({ age: 40, seed: 2, extra: { social: undefined } });
  const p = j.personagem();
  p.baph = j.novaBaph(5);
  const m0 = p.m, f0 = p.s.fel;
  j.encerrarBaph('heroi');
  assert.equal(p.baph.fim, 'heroi');
  assert.equal(p.baph.fase, 'fim');
  assert.ok(p.m > m0 && p.s.fel > f0 && p.baph.cabras >= 11);
  const k = jogo({ age: 40 });
  k.personagem().baph = k.novaBaph(30);
  k.encerrarBaph('fuga');
  assert.equal(k.personagem().baph.cabras, 0);
  // o esquema com os traficantes pode acabar em condenação
  const e = jogo({ age: 40, seed: 4 });
  e.personagem().baph = e.novaBaph(5);
  e.personagem().baph.fase = 'esquema';
  const ev = e.BAPH_EV.find(x => x.id === 'pf');
  e.Q.length = 0;
  e.rodarBaph(ev);
  const op = e.Q[0].ch[0];
  assert.match(op[0], /advogado/);
  e.Q[0].ch[1][1]();
  assert.equal(e.personagem().baph.fim, 'delator');
});

test('ferimentos da seita podem matar, e a morte explica o porquê', () => {
  const j = jogo({ age: 45 });
  const p = j.personagem();
  p.baph = j.novaBaph(5);
  const r = j.ferirSeita('!tentando fugir da ilha', 'à seita de Baphomet');
  assert.equal(r, '');
  assert.equal(p.vivo, false);
  assert.equal(p.baph.fim, 'morte');
  assert.match(p.morte.causa, /Baphomet/);
  assert.match(p.morte.porque, /seita/);
  const k = jogo({ age: 45 });
  k.die('um acidente suspeito de carro, ligado à Sociedade Aurora');
  assert.match(k.personagem().morte.porque, /Sociedade Aurora/);
  const l = jogo({ age: 45, extra: { s: { fel: 60, sau: 90, int: 60, apa: 70 } } });
  const ferido = l.ferirSeita('numa perseguição pela estrada', 'à seita de Baphomet');
  assert.equal(l.personagem().vivo, true);
  assert.match(ferido[0], /ferid[oa]/);
});

test('alta sociedade: o convite exige patrimônio ou fama altos', () => {
  const pobre = jogo({ age: 45 });
  assert.equal(pobre.elegivelSociedade(), false);
  for (let i = 0; i < 300; i++) pobre.anoSociedade();
  assert.equal(pobre.personagem().sociedade, null);
  const rico = jogo({ age: 45, seed: 9, extra: { m: 40000000 } });
  assert.equal(rico.elegivelSociedade(), true);
  let convite = null;
  for (let i = 0; i < 200 && !convite; i++) { rico.Q.length = 0; rico.anoSociedade(); convite = rico.Q[0]; }
  assert.ok(convite, 'o convite aparece');
  assert.match(convite.t, /envelope dourado/i);
  assert.match(convite.x, /Sociedade Aurora/);
  assert.match(convite.x, /cabras brancas/);
  // jovem rico demais ainda não entra
  const jovem = jogo({ age: 25, extra: { m: 90000000 } });
  assert.equal(jovem.elegivelSociedade(), false);
  // fama alta com patrimônio médio também vale
  const famoso = jogo({ age: 40, extra: { m: 4000000 } });
  famoso.personagem().social = { ativo: true, redes: { foto: 800000, curto: 500000, longo: 0 } };
  assert.equal(famoso.elegivelSociedade(), true);
});

test('Sociedade Aurora: custos, chantagem, exposição e quedas', () => {
  const finais = new Set();
  let ricoDeNovo = 0, queda = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const j = jogo({ age: 40, seed, extra: { m: 60000000 } });
    const p = j.personagem();
    p.sociedade = j.novaSociedade();
    const sorte = aleatorio(seed * 104729);
    let tinhaPago = 0;
    jogar(j, 'anoSociedade', (q, rot) => { p.m = Math.max(p.m, 5000000); p.caixaCent = Math.max(p.caixaCent, 500000000); return sorte() < .6 ? 0 : Math.floor(sorte() * rot.length); }, 40);
    const s = p.sociedade;
    assert.ok(s.expo >= 0 && s.expo <= 100 && s.chant >= 0 && s.chant <= 100);
    if (s.fim) finais.add(s.fim);
    if (s.pago) tinhaPago++;
    if (s.fim === 'queda') { queda++; assert.ok(p.prisao.entradas >= 1, 'queda tem prisão'); }
  }
  assert.ok(finais.size >= 4, 'finais: ' + [...finais]);
  assert.ok(queda >= 1, 'a queda existe');
});

test('Sociedade Aurora: iniciação cobra a taxa e dá o primeiro poder de chantagem a eles', () => {
  const j = jogo({ age: 50, seed: 6, extra: { m: 50000000 } });
  const p = j.personagem();
  p.sociedade = j.novaSociedade();
  j.Q.length = 0;
  j.anoSociedade();
  assert.match(j.Q[0].t, /envelope dourado/);
  j.Q[0].ch[0][1]();
  assert.equal(p.sociedade.fase, 'membro');
  j.Q.length = 0;
  p.sociedade.proximo = j.year();
  const antes = p.m;
  p.age++;
  j.anoSociedade();
  assert.match(j.Q[0].t, /juramento/);
  j.Q[0].ch[0][1]();
  assert.equal(p.sociedade.grau, 1);
  assert.ok(p.sociedade.chant >= 20, 'chantagem após o juramento');
  assert.ok(p.m < antes - 400000, 'a taxa foi paga');
  // quem recusa o convite recebe outro só depois de oito anos
  const k = jogo({ age: 50, seed: 3, extra: { m: 50000000 } });
  const q = k.personagem();
  q.sociedade = k.novaSociedade();
  k.Q.length = 0;
  k.anoSociedade();
  k.Q[0].ch[2][1]();
  assert.equal(q.sociedade.fim, 'recusou');
  for (let i = 0; i < 7; i++) { q.age++; k.Q.length = 0; k.anoSociedade(); assert.equal(k.Q.length, 0, 'sem novo convite antes de 8 anos'); }
  let convidou = false;
  for (let i = 0; i < 4 && !convidou; i++) { q.age++; k.Q.length = 0; k.anoSociedade(); convidou = k.Q.length > 0; }
  assert.ok(convidou, 'o segundo convite chega');
  assert.equal(q.sociedade.convites, 2);
});

test('Grão-Mestre rende dinheiro por ano e a queda pode vir depois', () => {
  const j = jogo({ age: 55, seed: 12, extra: { m: 30000000 } });
  const p = j.personagem();
  p.sociedade = j.novaSociedade();
  j.encerrarSociedade('grao');
  assert.equal(p.sociedade.fim, 'grao');
  const m0 = p.m;
  p.age++; j.Q.length = 0;
  j.anoSociedade();
  assert.ok(p.m > m0 + 300000, 'rendimentos da Sociedade');
  const k = jogo({ age: 55, seed: 12, extra: { m: 30000000 } });
  k.personagem().sociedade = k.novaSociedade();
  k.encerrarSociedade('queda');
  assert.ok(k.estaPreso(), 'queda leva à prisão');
  assert.ok(k.personagem().m < 30000000 * .7, 'bens bloqueados');
});

test('o save guarda as duas histórias e migra saves antigos', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  assert.equal(p.baph, null);
  assert.equal(p.sociedade, null);
  p.baph = j.novaBaph(9);
  p.baph.fase = 'ilha';
  p.baph.ilha = true;
  p.baph.feitos.push('desembarque');
  p.sociedade = j.novaSociedade();
  p.sociedade.grau = 2;
  const copia = JSON.parse(JSON.stringify(p));
  const k = jogo({ age: 40 });
  k.carregar(copia);
  const q = k.personagem();
  assert.equal(q.baph.fase, 'ilha');
  assert.equal(q.baph.ilha, true);
  assert.equal(JSON.stringify(q.baph.feitos), '["desembarque"]');
  assert.equal(q.sociedade.grau, 2);
  // save de uma versão com campos faltando
  const velho = JSON.parse(JSON.stringify(p));
  delete velho.baph.feitos; delete velho.baph.ali; delete velho.sociedade.feitos;
  const m = jogo({ age: 40 });
  m.carregar(velho);
  assert.equal(JSON.stringify(m.personagem().baph.feitos), '[]');
  assert.equal(JSON.stringify(m.personagem().baph.ali), '{"pol":0,"imp":0}');
  assert.equal(JSON.stringify(m.personagem().sociedade.feitos), '[]');
  const semNada = JSON.parse(JSON.stringify(p));
  delete semNada.baph; delete semNada.sociedade;
  const n = jogo({ age: 40 });
  n.carregar(semNada);
  assert.equal(n.personagem().baph, null);
  assert.equal(n.personagem().sociedade, null);
});
