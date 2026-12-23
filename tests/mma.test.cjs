const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 24, g = 'M', m = 500000, seed = 777 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,M,year,ageUp,confirmarAno,
      ARTES,ARTE_ID,ARTE_BJJ,MMA_ORGS,MMA_ORG,MMA_GYMS,MMA_CLASSES_M,MMA_CLASSES_F,JJ_RITMOS,
      artS,artNovo,artComecar,artTreinar,artSpar,artSeminario,artAprender,artEscolherGolpe,artPode,artPromover,artRank,artProxima,artBloqueioComp,artCompetir,artOpcoes,artFase,artFechar,artAuto,artCarga,artDilui,
      anoArtes,anoMMA,anoLesaoMMA,artTecEf,artMastery,artMelhorGolpe,artBloqueioAcad,artTrocar,artAulas,
      mmaForca,mmaDom,mmaTec,mmaNovo,mmaComecar,mmaTreinar,mmaSpar,mmaBloqueioLuta,mmaIniciar,mmaMontarLuta,mmaOpcoes,mmaFase,mmaAuto,mmaFimLuta,mmaAdversario,mmaTituloLiberado,mmaTitulo,mmaAposentar,mmaOfertaUFC,
      renderMMA,renderArte,renderMMAHome,executarMMA,mmaNav,mmaReg,
      ufcLista,ufcQuadro,ufcNaPos,ufcSorteia,ufcAno,ufcBloqueio,ufcDesafiar,renderUFC,setAba:a=>{mmaAba=a}};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Lutador Teste', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 2, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'curto', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const tem = re => mc().some(b => !b.disabled && re.test(b.textContent));
  const tela = () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent;
  // fecha todos os diálogos pendentes, clicando no primeiro botão habilitado
  const fechar = (limite = 80) => { let n = 0; while (api.Q.length + (elements.get('modal')?.hidden === false ? 1 : 0) > 0 && n++ < limite) { const b = mc().find(b => !b.disabled); if (!b) break; b.onclick(); } };
  return { ...api, texto: tela, mc, clicar, tem, tela, fechar, el: id => elements.get(id) };
}
const treina = (j, id, tec, ri = 0) => {
  const p = j.personagem();
  const a = j.ARTE_ID[id];
  p.artes ??= {};
  p.artes[id] = j.artNovo(a, a.acad[1]);
  p.artes[id].tec = tec; p.artes[id].ri = ri;
  return p.artes[id];
};

// ---------- dados ----------
test('0.44 dados: dez artes, golpes únicos, categorias consistentes e graduações crescentes', () => {
  const j = jogo();
  assert.ok(j.ARTES.length >= 9, 'artes marciais além do jiu-jitsu');
  const ids = new Set(), golpes = new Set();
  let total = 0;
  for (const a of j.ARTES) {
    assert.ok(!ids.has(a.id), 'id repetido ' + a.id); ids.add(a.id);
    assert.ok(a.ranks.length >= 8, a.id + ' tem poucas graduações');
    for (let i = 1; i < a.ranks.length; i++) assert.ok(a.ranks[i].tec >= a.ranks[i - 1].tec, a.id + ' graduação ' + i);
    assert.ok(a.golpes.length >= 20, a.id + ' tem poucos golpes: ' + a.golpes.length);
    for (const g of a.golpes) {
      assert.ok(!golpes.has(g[0]), 'golpe repetido ' + g[0]); golpes.add(g[0]); total++;
      assert.ok(a.cats[g[2]], a.id + ': categoria desconhecida ' + g[2]);
      assert.ok([1, 2, 3].includes(g[3]));
      assert.ok(['soco', 'chute', 'clinch', 'queda', 'ctrl', 'rasp', 'sub', 'def'].includes(a.cats[g[2]][1]), 'classe MMA ' + a.cats[g[2]][1]);
    }
    for (const x of a.acoes) {
      assert.ok(a.cats[x.cat], a.id + ': ação com categoria ' + x.cat);
      assert.ok(a.golpes.some(g => g[2] === x.cat && g[3] === 1), a.id + ': a categoria ' + x.cat + ' precisa de um golpe básico');
      if (x.fin) assert.ok(a.sis.fins.includes(x.fin[0]), a.id + ': final ' + x.fin[0]);
    }
    const eids = new Set();
    for (const e of a.eventos) { assert.ok(!eids.has(e.id)); eids.add(e.id); assert.ok(e.t >= 1 && e.t <= 5); assert.ok(e.ri == null || e.ri < a.ranks.length, a.id + ' ' + e.id); }
    assert.ok(a.eventos.length >= 5, a.id + ' campeonatos');
    assert.ok(a.eventos.some(e => e.t >= 4), a.id + ' sem campeonato mundial');
    assert.ok(a.acad.length >= 4 && a.acad.some(c => c.mens === 0 && c.cls === 1), a.id + ' precisa de opção gratuita para famílias de baixa renda');
  }
  assert.ok(total >= 230, 'golpes com nome no total: ' + total);
});

test('0.44 dados: nomes reais de eventos e equipes', () => {
  const j = jogo();
  const nomes = JSON.stringify(j.ARTES) + JSON.stringify(j.MMA_ORGS) + JSON.stringify(j.MMA_GYMS);
  for (const real of ['Rajadamnern', 'Lumpinee', 'Chute Boxe', 'Black House', 'American Top Team', 'Top Team', 'Jungle Fight', 'Shooto Brasil', 'Mr. Cage', 'Cage Warriors', 'LFA', 'PFL', 'ONE Championship', 'UFC', 'Dana White', 'K-1', 'Glory', 'Grand Slam IJF', 'Instituto Reação', 'Jogos Olímpicos', 'Kodokan'.replace('Kodokan', 'Sogipa'), 'Abadá-Capoeira', 'Cordão de Ouro', 'Grupo Senzala', 'JKA', 'Kyokushin'])
    assert.ok(nomes.includes(real), 'falta ' + real);
});

test('0.44 dados: categorias de peso e organizações', () => {
  const j = jogo();
  assert.equal(j.MMA_CLASSES_M.length, 8);
  assert.equal(j.MMA_CLASSES_F.length, 4);
  assert.deepEqual(j.MMA_ORGS.map(o => o.t).filter((v, i, a) => a.indexOf(v) === i).sort().join(''), '01234');
  assert.ok(j.MMA_ORG.ufc && j.MMA_ORG.dwcs.contender);
});

// ---------- artes ----------
test('0.44 artes: começar, treinar e respeitar idade mínima e limites do ano', () => {
  const j = jogo({ age: 6 });
  assert.equal(j.artComecar('boxe', 'bx_projeto'), false, 'boxe só aos 8');
  assert.equal(j.artComecar('judo', 'jd_bairro'), true);
  j.fechar();
  const st = j.artS('judo');
  assert.ok(st && st.ri === 0 && st.tec === 0);
  for (let i = 0; i < 6; i++) assert.ok(j.artTreinar('judo'));
  assert.equal(j.artTreinar('judo'), false, 'limite de 6 por ano');
  assert.ok(st.tec > 3);
  assert.equal(j.artSpar('judo'), false, 'sparring só aos 12');
});

test('0.44 artes: aprender golpes exige graduação para os difíceis e aumenta o domínio', () => {
  const j = jogo();
  const st = treina(j, 'muaythai', 20, 0);
  const a = j.ARTE_ID.muaythai;
  j.artAprender('muaythai');
  j.clicar(/Joelhadas/);
  const dificeis = j.mc().filter(b => /Khao Loi/.test(b.textContent));
  assert.ok(dificeis[0].disabled, 'golpe difícil bloqueado na graduação inicial');
  j.clicar(/Khao Trong/);
  assert.ok(st.golpes.mt_khaotrong >= 20);
  j.fechar();
  st.ri = 8;
  j.artEscolherGolpe('muaythai', 'joelhos');
  j.clicar(/Khao Loi/);
  assert.ok(st.golpes.mt_khaoloi >= 20);
  assert.equal(j.artMelhorGolpe(a, st, 'joelhos').n.startsWith('Khao'), true);
});

test('0.44 artes: graduação pede tempo, técnica e títulos nas graduações altas', () => {
  const j = jogo();
  const st = treina(j, 'boxe', 0, 0);
  const a = j.ARTE_ID.boxe;
  assert.equal(j.artPode(a, st).ok, false);
  st.tec = 80; st.anosR = 3;
  assert.equal(j.artPode(a, st).ok, true);
  assert.ok(j.artPromover(a, st, false));
  assert.equal(st.ri, 1);
  st.ri = a.ranks.length - 2; st.tec = 99; st.anosR = 9; st.medalhas.ouro = 0;
  assert.equal(j.artPode(a, st).ok, false, 'campeão mundial exige títulos');
  st.medalhas.ouro = 6;
  assert.equal(j.artPode(a, st).ok, true);
});

test('0.44 artes: carga de treino divide o ganho quando há artes demais', () => {
  const j = jogo();
  for (const id of ['boxe', 'judo', 'muaythai', 'wrestling']) { const st = treina(j, id, 30); st.ritmo = 'atleta'; }
  assert.ok(j.artCarga() > 40);
  assert.ok(j.artDilui() < .5);
  const solo = jogo(); const s2 = treina(solo, 'boxe', 30); s2.ritmo = 'atleta';
  assert.equal(solo.artDilui(), 1);
  const antes = j.artS('boxe').tec; j.anoArtes();
  const ganhoMuitas = j.artS('boxe').tec - antes;
  const a2 = s2.tec; solo.anoArtes();
  assert.ok(solo.artS('boxe').tec - a2 > ganhoMuitas, 'treinar uma arte só rende mais por arte');
});

test('0.44 artes: campeonato respeita graduação, ano olímpico e fama de convite', () => {
  const j = jogo();
  const st = treina(j, 'judo', 70, 8);
  const a = j.ARTE_ID.judo, oly = a.eventos.find(e => e.id === 'jd_oly');
  const anoOlimp = j.year() % 4 === 0;
  st.fama = 30;
  if (!anoOlimp) assert.match(j.artBloqueioComp(a, oly), /Olimpíada/);
  const est = a.eventos.find(e => e.id === 'jd_est');
  assert.equal(j.artBloqueioComp(a, est), '');
  st.ri = 0;
  assert.match(j.artBloqueioComp(a, a.eventos.find(e => e.id === 'jd_slam')), /Exige/);
});

test('0.44 artes: disputar um campeonato no automático gera resultado e registra a campanha', () => {
  const j = jogo();
  const st = treina(j, 'boxe', 55, 4);
  const a = j.ARTE_ID.boxe;
  assert.ok(j.artCompetir('boxe', 'bx_est'));
  j.clicar(/deixar o mestre guiar/);
  j.fechar();
  assert.equal(st.compAno.bx_est, j.year());
  assert.ok(st.lutas.tot >= 1);
  assert.equal(j.artBloqueioComp(a, a.eventos[0]), 'Você já disputou neste ano');
});

test('0.44 artes: cada arte tem um sistema de luta que termina e não trava', () => {
  for (const a of jogo().ARTES) {
    const j = jogo({ seed: 5 + a.id.length });
    const st = treina(j, a.id, 60, 5);
    let fins = 0;
    for (let i = 0; i < 40; i++) {
      const lt = { a: j.ARTE_ID[a.id], ev: a.eventos[0], op: { nome: 'Rival', equipe: 'X', tec: 55, cond: 50, estilo: 'técnico' }, fase: 0, pts: [0, 0], pen: [0, 0], relato: [], fim: null, mom: 0 };
      let n = 0;
      while (!lt.fim && n++ < 30) j.artFase(lt, j.artAuto(lt));
      assert.ok(lt.fim, a.id + ' não terminou');
      if (lt.fim.fin) fins++;
    }
    assert.ok(st.tec === 60);
  }
});

test('0.44 artes: a técnica faz diferença no resultado das lutas', () => {
  const j = jogo({ seed: 31 });
  const forte = treina(j, 'boxe', 90, 8), a = j.ARTE_ID.boxe;
  const taxa = tec => {
    forte.tec = tec; let v = 0;
    for (let i = 0; i < 200; i++) {
      const lt = { a, ev: a.eventos[0], op: { nome: 'Rival', equipe: 'X', tec: 45, cond: 50, estilo: 'técnico' }, fase: 0, pts: [0, 0], pen: [0, 0], relato: [], fim: null, mom: 0 };
      while (!lt.fim) j.artFase(lt, j.artAuto(lt));
      if (lt.fim.venceu) v++;
    }
    return v / 200;
  };
  assert.ok(taxa(90) > taxa(20) + .25, 'forte ganha muito mais que fraco');
});

test('0.44 artes: academias elite exigem graduação e a família não paga mensalidade alta', () => {
  const j = jogo({ age: 12 });
  j.personagem().cls = 1;
  const st = treina(j, 'judo', 10, 1);
  const ct = j.ARTE_ID.judo.acad.find(x => x.id === 'jd_ct');
  assert.match(j.artBloqueioAcad(j.ARTE_ID.judo, ct, st), /Exige|A partir/);
  const pin = j.ARTE_ID.judo.acad.find(x => x.id === 'jd_pinheiros');
  assert.match(j.artBloqueioAcad(j.ARTE_ID.judo, pin, st), /família|bolsa/i);
});

// ---------- MMA ----------
test('0.44 MMA: a força vem das artes e há buracos quando falta uma base', () => {
  const j = jogo();
  assert.ok(j.mmaForca().geral <= 6);
  treina(j, 'muaythai', 80, 6);
  const f1 = j.mmaForca();
  assert.ok(f1.str >= 78 && f1.wr < 20 && f1.gr === 0, JSON.stringify(f1));
  treina(j, 'wrestling', 70, 5);
  const p = j.personagem();
  p.jj = { tec: 75, golpes: {}, ritmo: 'regular', parou: false, fi: 0, grau: 0 };
  const f2 = j.mmaForca();
  assert.ok(f2.wr >= 68 && f2.gr >= 70, JSON.stringify(f2));
  assert.ok(f2.geral > f1.geral + 10, 'completo vale mais que especialista');
});

test('0.44 MMA: golpes com nome das artes aparecem nas opções da luta', () => {
  const j = jogo();
  const mt = treina(j, 'muaythai', 60, 6); mt.golpes.mt_alto = 70;
  const wr = treina(j, 'wrestling', 60, 6); wr.golpes.wr_double = 80;
  const t = j.mmaTec('chute');
  assert.match(t.n, /Chute alto/);
  assert.equal(j.mmaTec('queda').n, 'Double leg');
  assert.equal(j.mmaTec('sub').n, 'Finalização improvisada', 'sem arte de chão, só improviso');
});

test('0.44 MMA: entrar na academia pede categoria e cria o lutador', () => {
  const j = jogo({ age: 13 });
  assert.equal(j.mmaComecar('mg_bairro'), false, 'a partir dos 14 anos');
  const k = jogo({ age: 19, g: 'F' });
  assert.equal(k.mmaComecar('mg_bairro'), true);
  assert.ok(k.mc().some(b => /Peso palha/.test(b.textContent)), 'categorias femininas do UFC');
  k.clicar(/Peso mosca/);
  k.fechar();
  const m = k.personagem().mma;
  assert.ok(m && m.cat === 'Peso mosca' && !m.pro && m.cartel.v === 0);
});

test('0.44 MMA: elegibilidade escalona do amador ao UFC', () => {
  const j = jogo({ age: 22 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  assert.equal(j.mmaBloqueioLuta(j.MMA_ORG.amador), '');
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.regional), /3 lutas amadoras/);
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.jungle), /profissional/);
  m.am = { v: 2, d: 1 };
  assert.equal(j.mmaBloqueioLuta(j.MMA_ORG.regional), '');
  m.pro = true;
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.amador), /já é profissional/);
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.jungle), /vitórias/);
  m.cartel.v = 8; m.fama = 30;
  assert.equal(j.mmaBloqueioLuta(j.MMA_ORG.jungle), '');
  assert.equal(j.mmaBloqueioLuta(j.MMA_ORG.dwcs), '');
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.ufc), /contrato/);
  m.contrato = { lutas: 4, valor: 1 };
  assert.equal(j.mmaBloqueioLuta(j.MMA_ORG.ufc), '');
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.jungle), /contrato com o UFC/);
  m.lutasAno[j.year()] = 3;
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.ufc), /Limite/);
});

test('0.44 MMA: menor de 18 não luta e lesão impede o octógono', () => {
  const j = jogo({ age: 16 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.amador), /18 anos/);
  const k = jogo({ age: 25 });
  k.mmaComecar('mg_bairro'); k.clicar(/Peso leve/); k.fechar();
  k.personagem().mmaLes = { nome: 'Lesão no ombro', anos: 2 };
  assert.match(k.mmaBloqueioLuta(k.MMA_ORG.amador), /Lesionad/);
});

test('0.44 MMA: luta completa pelo fluxo de diálogos atualiza cartel, fama e luta do ano', () => {
  const j = jogo({ age: 24, seed: 4242 });
  treina(j, 'boxe', 40, 4); treina(j, 'wrestling', 40, 4);
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  assert.ok(j.mmaIniciar(j.MMA_ORG.amador));
  assert.match(j.tela(), /Adversário/);
  j.clicar(/Camp padrão/);
  j.clicar(/córner guiar/);
  assert.match(j.tela(), /Vitória|Derrota|Empate/);
  j.fechar();
  assert.equal(m.lutasAno[j.year()], 1);
  assert.equal(m.am.v + m.am.d + (m.hist.some(x => x.tipo === 'Empate') ? 1 : 0), 1);
  assert.ok(m.hist.length >= 2);
});

test('0.44 MMA: lutador completo vence muito mais que lutador de uma arte só (mesmo nível)', () => {
  const taxa = (setup, org) => {
    const j = jogo({ age: 25, seed: 99 });
    setup(j);
    const p = j.personagem();
    p.mma = j.mmaNovo(j.MMA_GYMS[1], j.MMA_CLASSES_M[3]);
    p.mma.pro = true; p.mma.cond = 70; p.mma.int = 40;
    let v = 0; const N = 160;
    for (let i = 0; i < N; i++) {
      const lt = j.mmaMontarLuta(j.MMA_ORG[org], {}, null);
      let n = 0;
      while (!lt.fim && n++ < 40) j.mmaFase(lt, j.mmaAuto(lt));
      assert.ok(lt.fim, 'luta travada');
      if (lt.fim.venceu) v++;
    }
    return v / N;
  };
  const completo = taxa(j => { treina(j, 'muaythai', 55, 5); treina(j, 'wrestling', 55, 5); j.personagem().jj = { tec: 55, golpes: {}, ritmo: 'regular', parou: false, fi: 0, grau: 0 }; }, 'jungle');
  const so1 = taxa(j => { treina(j, 'muaythai', 55, 5); }, 'jungle');
  const nada = taxa(() => {}, 'jungle');
  assert.ok(completo > so1 + .12, `completo ${completo} x uma arte ${so1}`);
  assert.ok(so1 > nada, `uma arte ${so1} x nada ${nada}`);
  assert.ok(nada < .2, 'sem artes marciais o lutador não passa do amador: ' + nada);
});

test('0.44 MMA: adversários ficam mais fortes a cada nível, até o campeão do UFC', () => {
  const j = jogo({ age: 25 });
  const med = org => { let s = 0; for (let i = 0; i < 80; i++) s += j.mmaAdversario(org, org.ufc ? 8 : null).skill; return s / 80; };
  const ms = ['amador', 'regional', 'jungle', 'lfa'].map(id => med(j.MMA_ORG[id]));
  for (let i = 1; i < ms.length; i++) assert.ok(ms[i] > ms[i - 1], ms.join(','));
  assert.ok(j.mmaAdversario(j.MMA_ORG.ufc, 0).skill >= 90);
  assert.ok(j.mmaAdversario(j.MMA_ORG.ufc, 15).skill < j.mmaAdversario(j.MMA_ORG.ufc, 1).skill);
});

test('0.44 MMA: ranking do UFC sobe com vitórias, cai com derrotas e a disputa de cinturão é liberada', () => {
  const j = jogo({ age: 27, seed: 3 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso médio/); j.fechar();
  const m = j.personagem().mma;
  Object.assign(m, { pro: true, contrato: { lutas: 5, valor: 1 }, rankPos: 8, seq: 0, fama: 40, tierMax: 3 });
  m.cartel.v = 12;
  const jogar = (v, rankOp) => {
    const lt = j.mmaMontarLuta(j.MMA_ORG.ufc, {}, rankOp); lt.op.rank = rankOp;
    j.mmaFimLuta(lt, { venceu: v, tipo: v ? 'decisão unânime' : 'nocaute', golpe: '', fin: !v, emp: false, cartoes: '', rounds: 3 });
    j.fechar();
  };
  jogar(true, 5);
  assert.ok(m.rankPos <= 6, 'subiu: ' + m.rankPos);
  jogar(true, 3); jogar(true, 2);
  assert.ok(m.rankPos <= 4 && m.seq === 3);
  assert.equal(j.mmaTituloLiberado(), true);
  const antes = m.rankPos; jogar(false, 2);
  assert.ok(m.rankPos == null || m.rankPos > antes, 'perdeu posição');
  // título
  m.rankPos = 2; m.seq = 3; m.contrato.lutas = 4;
  const lt = j.mmaMontarLuta(j.MMA_ORG.ufc, { titulo: 1 }, 0);
  assert.equal(lt.rounds, 5);
  j.mmaFimLuta(lt, { venceu: true, tipo: 'nocaute', golpe: 'Direto de direita', fin: true, emp: false, cartoes: '', rounds: 2 });
  j.fechar();
  assert.equal(m.campeao, true);
  assert.equal(m.rankPos, 0);
  assert.equal(m.cinturoes.length, 1);
  assert.ok(m.fama >= 50);
});

test('0.44 MMA: bolsas crescem do regional ao UFC e o campeão ganha muito mais', () => {
  const j = jogo({ age: 28 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  m.fama = 30; m.cartel.v = 10;
  const dinheiro0 = j.personagem().caixaCent;
  const lt = j.mmaMontarLuta(j.MMA_ORG.jungle, {}, null);
  j.mmaFimLuta(lt, { venceu: true, tipo: 'decisão unânime', golpe: '', fin: false, emp: false, cartoes: '', rounds: 3 });
  j.fechar();
  assert.ok(j.personagem().caixaCent > dinheiro0, 'recebeu a bolsa');
  m.contrato = { lutas: 4, valor: 1 }; m.campeao = true; m.rankPos = 0;
  const d1 = j.personagem().caixaCent;
  const lt2 = j.mmaMontarLuta(j.MMA_ORG.ufc, { defesa: 1 }, 2);
  j.mmaFimLuta(lt2, { venceu: true, tipo: 'decisão unânime', golpe: '', fin: false, emp: false, cartoes: '', rounds: 5 });
  j.fechar();
  assert.ok(j.personagem().caixaCent - d1 > 5000000, 'campeão do UFC ganha milhões (em centavos)');
  assert.equal(m.defesas, 1);
});

test('0.44 MMA: Contender Series e proposta do UFC geram contrato de quatro lutas', () => {
  const j = jogo({ age: 26 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  m.pro = true;
  j.mmaOfertaUFC('direta');
  j.clicar(/Assinar com o UFC/);
  j.fechar();
  assert.equal(m.contrato.lutas, 4);
  assert.ok(m.hist.some(x => x.tipo === 'UFC'));
});

test('0.44 MMA: ritmo, academia e anos — evolução anual não quebra e a carga pesa', () => {
  const j = jogo({ age: 22 });
  treina(j, 'muaythai', 20, 2);
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  const int0 = m.int, tec0 = j.artS('muaythai').tec;
  j.anoArtes(); j.anoMMA();
  j.fechar();
  assert.ok(m.int > int0 && j.artS('muaythai').tec > tec0);
  m.parou = true; const c = m.cond; j.anoMMA(); assert.ok(m.cond < c);
});

test('0.44 MMA: aposentadoria e Hall da Fama para campeões', () => {
  const j = jogo({ age: 35 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  const m = j.personagem().mma;
  m.cinturoes.push({ ano: 2030, cat: 'Peso leve' });
  assert.ok(j.mmaAposentar());
  j.clicar(/Aposentar-se/);
  j.fechar();
  assert.equal(m.aposentado, true);
  assert.equal(m.hof, true);
  assert.match(j.mmaBloqueioLuta(j.MMA_ORG.amador), /Aposentado/);
});

// ---------- telas ----------
test('0.44 telas: aba MMA lista as artes, Jiu-Jitsu dentro do MMA e nenhuma tela quebra', () => {
  const j = jogo({ age: 20 });
  let h = j.renderMMA();
  assert.match(h, /data-k="mma:aba:bjj"/);
  assert.match(h, /data-k="mma:aba:muaythai"/);
  assert.match(h, /Onde treinar MMA/);
  for (const a of j.ARTES) { j.setAba(a.id); const t = j.renderMMA(); assert.match(t, /Onde treinar/); assert.match(t, new RegExp('art:comecar:' + a.id)); }
  for (const a of j.ARTES) { treina(j, a.id, 40, 3); j.setAba(a.id); const t = j.renderMMA(); assert.match(t, /Campeonatos/); assert.match(t, /Aprender ou aperfeiçoar/); assert.match(t, /Pedir o exame/); }
  j.setAba('mma');
  assert.match(j.renderMMA(), /Artes marciais que formam o seu MMA/);
  j.setAba('bjj');
  assert.match(j.renderMMA(), /Onde treinar/);
  j.setAba('mma');
  j.mmaComecar('mg_bairro'); j.clicar(/Peso leve/); j.fechar();
  h = j.renderMMAHome();
  assert.match(h, /Treino de MMA integrado/);
  assert.match(h, /Lutar: Torneio Amador/);
  assert.match(h, /não é profissional|contrato/);
});

test('0.44 telas: ações do MMA e das artes funcionam pelo despacho de cliques', () => {
  const j = jogo({ age: 23, seed: 8 });
  assert.equal(j.executarMMA('art:comecar:karate:kr_bairro'), true); j.fechar();
  assert.ok(j.artS('karate'));
  assert.equal(j.executarMMA('art:treinar:karate'), true);
  assert.equal(j.executarMMA('art:aprender:karate'), true); j.clicar(/Tsuki/); j.clicar(/Oi-tsuki/); j.fechar();
  assert.ok(j.artS('karate').golpes.kr_oi >= 20);
  assert.equal(j.executarMMA('mma:entrar:mg_bairro'), true); j.clicar(/Peso pena/); j.fechar();
  assert.equal(j.executarMMA('mma:treinar'), true);
  assert.equal(j.executarMMA('mma:cardio'), true);
  assert.equal(j.executarMMA('art:desconhecida:karate'), false);
  assert.equal(j.executarMMA('art:treinar:inexistente'), false);
});

test('0.45.2 a lesão cura com os anos mesmo treinando só uma arte, sem carreira de MMA', () => {
  const j = jogo();
  const p = j.personagem();
  treina(j, 'kickboxing', 30);
  assert.ok(!p.mma, 'sem carreira de MMA');
  p.mmaLes = { nome: 'Mão quebrada', anos: 1 };
  j.anoLesaoMMA();
  assert.equal(p.mmaLes, null);
  p.mmaLes = { nome: 'Lesão no joelho (menisco)', anos: 2 };
  j.anoLesaoMMA();
  assert.equal(p.mmaLes.anos, 1);
  j.anoLesaoMMA();
  assert.equal(p.mmaLes, null);
});

test('0.45.3 depois de curar há um ano de folga sem novas lesões', () => {
  const j = jogo();
  const p = j.personagem();
  p.mmaLes = { nome: 'Mão quebrada', anos: 1 };
  j.anoLesaoMMA();
  assert.equal(p.mmaLes, null);
  assert.equal(p.mmaImune, 1);
  j.anoLesaoMMA();
  assert.equal(p.mmaImune, 0);
});

test('0.45.4 a lesão cura em cada arte marcial, com a vida seguindo pela virada de ano real', () => {
  for (const art of ['muaythai', 'boxe', 'kickboxing', 'wrestling', 'judo', 'karate', 'taekwondo', 'capoeira', 'lutalivre']) {
    const j = jogo({ seed: 31 });
    treina(j, art, 30, 1);
    const p = j.personagem();
    p.mmaLes = { nome: 'Lesão no ombro', anos: 2 };
    j.ageUp(); j.fechar();
    assert.ok(p.mmaLes && p.mmaLes.anos === 1, art + ': depois de 1 ano falta 1');
    j.ageUp(); j.fechar();
    assert.equal(p.mmaLes, null, art + ': curou depois de 2 anos');
    assert.equal(p.mmaImune >= 0, true);
  }
});

test('0.45.4 lesão cura mesmo com a carreira de MMA aposentada ou os treinos pausados', () => {
  const j = jogo({ seed: 32 });
  const p = j.personagem();
  treina(j, 'boxe', 30, 1);
  p.artes.boxe.parou = true;
  p.mmaLes = { nome: 'Mão quebrada', anos: 1 };
  j.ageUp(); j.fechar();
  assert.equal(p.mmaLes, null);
  const k = jogo({ seed: 33 });
  const q = k.personagem();
  q.mma = { aposentado: true, parou: true, usos: {}, patro: [] };
  q.mmaLes = { nome: 'Mão quebrada', anos: 1 };
  k.ageUp(); k.fechar();
  assert.equal(q.mmaLes, null);
});

test('0.45.4 ninguém fica lesionado por mais de 2 anos seguidos treinando muito', () => {
  for (const art of ['muaythai', 'kickboxing', 'lutalivre']) {
    const j = jogo({ seed: 40, age: 20, m: 5000000 });
    treina(j, art, 40, 3);
    const p = j.personagem();
    let seguidos = 0, max = 0;
    for (let a = 0; a < 12; a++) {
      j.ageUp(); j.fechar();
      if (!p.vivo) break;
      p.s.sau = 90;
      seguidos = p.mmaLes ? seguidos + 1 : 0; max = Math.max(max, seguidos);
    }
    assert.ok(max <= 2, art + ': lesionado por ' + max + ' anos seguidos');
  }
});

test('0.57 UFC: vencer sempre sobe, e quem está em #11 chega ao cinturão', () => {
  const j = jogo({ age: 27, seed: 5 });
  j.mmaComecar('mg_bairro'); j.clicar(/Peso médio/); j.fechar();
  const m = j.personagem().mma; m.pro = true;
  const luta = (v, ctx, r) => { const lt = j.mmaMontarLuta(j.MMA_ORG.ufc, ctx, r); j.mmaFimLuta(lt, { venceu: v, tipo: 'decisão unânime', golpe: '', fin: false, emp: false, cartoes: '', rounds: 3 }); j.fechar(); };
  for (let r = 1; r <= 15; r++) for (let p = 2; p <= 15; p++) if (r !== p) { Object.assign(m, { rankPos: p, campeao: false, contrato: { lutas: 9 }, lutasAno: {} }); luta(true, { alvo: j.ufcNaPos(r).id }, r); assert.equal(m.rankPos, r < p ? r : p - 1, `#${p} venceu #${r}`); }
  Object.assign(m, { rankPos: 11, seq: 0, contrato: { lutas: 9 } }); let n = 0;
  while (!j.mmaTituloLiberado() && n++ < 12) { const x = j.ufcSorteia(); luta(true, { alvo: x.f.id }, x.r); }
  assert.ok(n <= 10, 'lutas até a disputa: ' + n);
  const camp = j.ufcNaPos(0); luta(true, { titulo: 1, alvo: camp.id }, 0); assert.equal(m.campeao, true); assert.equal(j.ufcQuadro()[0].eu, true); assert.equal(j.ufcQuadro()[1].f.id, camp.id, 'o ex-campeão vira #1');
  const d = j.ufcNaPos(3); luta(false, { defesa: 1, alvo: d.id }, 3); assert.equal(m.campeao, false); assert.equal(j.ufcQuadro()[0].f.id, d.id, 'quem venceu leva o cinturão'); assert.equal(m.rankPos, 1);
  Object.assign(m, { rankPos: 15 }); luta(false, { alvo: j.ufcNaPos(9).id }, 9); assert.equal(m.rankPos, null);
});

test('0.57 UFC: a tela mostra 16 lutadores fixos e o desafio respeita as regras', () => {
  for (const g of ['M', 'F']) {
    const j = jogo({ age: 27, seed: 8, g }), p = j.personagem(); j.mmaComecar('mg_bairro'); j.clicar(g === 'M' ? /Peso leve/ : /Peso galo/); j.fechar();
    const m = p.mma; p.caixaCent = 90000000; Object.assign(m, { pro: true, rankPos: 11, seq: 2, fama: 30, contrato: { lutas: 4 } });
    const Q = j.ufcQuadro(); assert.equal(Q.length, 16); assert.equal(Q[11].eu, true); assert.equal(new Set(Q.filter(x => x.f).map(x => x.f.nome)).size, 15);
    const tela = j.renderUFC(); assert.doesNotMatch(tela, /undefined|NaN/); assert.match(tela, /#11 do ranking/); assert.equal((tela.match(/mma:desafiar/g) || []).length, 15); assert.deepEqual(j.ufcQuadro().map(x => x.f?.id), Q.map(x => x.f?.id), 'não muda ao abrir de novo');
    assert.match(j.ufcBloqueio(Q[0]), /top 4/); assert.match(j.ufcBloqueio(Q[2]), /posições acima/); assert.equal(j.ufcBloqueio(Q[7]), ''); assert.equal(j.ufcDesafiar(Q[2].f.id), false);
    let aceito = 0, recusado = 0;
    for (const pos of [7, 8, 9, 12]) { m.lutasAno = {}; j.fechar(); Object.assign(m, { rankPos: 11, contrato: { lutas: 4 }, parou: false }); j.personagem().mmaLes = null; const x = j.ufcQuadro()[pos]; assert.equal(j.ufcDesafiar(x.f.id), true); j.clicar(/com respeito/); if (/camp de preparação/.test(j.texto())) { aceito++; assert.match(j.texto(), new RegExp(x.f.nome.split(' ').pop())); assert.match(j.texto(), new RegExp('#' + x.r)); } else { recusado++; assert.match(j.ufcBloqueio(x), /Recusou|Limite/); } }
    assert.equal(aceito + recusado, 4); j.fechar(); Object.assign(m, { rankPos: 11, lutasAno: {}, contrato: { lutas: 4 } }); j.personagem().mmaLes = null; assert.match(j.ufcBloqueio(j.ufcQuadro()[10]), /Limite|Recusou/);
    for (let a = 0; a < 30; a++) j.ufcAno(); const L = j.ufcQuadro(); assert.equal(L.length, 16); assert.ok(L.filter(x => x.f).every(x => x.f.a <= 41 && x.f.s >= 55 && x.f.s <= 99)); assert.equal(m.rankPos, 11, 'a fila dos outros não mexe na sua posição');
  }
});
