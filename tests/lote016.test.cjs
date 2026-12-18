const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 11, g = 'M', uf = 'São Paulo', reg = 'SE', cid = 'São Paulo', m = 5000000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,die,ask,prepararNPC,person,acoesPessoa,RELS,executarAcao,ACTS,
      iniciarCombate,concluirCombate,irmaoDe,alvoInfantil,alvoAdulto,alvoCombate,MOV_COMBATE,statsMov,adversarioAnonimo,comOpcaoBriga,visCombate,
      gerarMapa,mapaGanhavel,passoMapa,destinosMapa,passoGuarda,iniciarFuga,iniciarTarefa,recolherPrisao,anoPrisao,estaPreso,atoInfracional,apreensaoMenor,flagrante,
      executarCrime,entrarCrime,riscoFuga,procuradoPolicia,faccoesNoEstado,escolherEstado,mudarEstado,capturaFugitivo,fugirDaPolicia,naCrime,renderCrime,anoCrime,ACOES_CRIME,EVENTOS_CRIME,
      morro,poderMorro,lojaArmas,comprarBoca,gestaoBoca,negociacao,tiroteio,expandirTerritorio,rendaBocas,ARSENAL,armado,occ,eventoCrime,pedirParaSair,checarRecaptura,FACCOES,
      LARG_MAPA,ALT_MAPA,render};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid, uf, reg, cor: 'Parda', cls: 1, seed: seed * 104729 + 7,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [{ n: 'Mae Souza', a: 60, g: 'F', cor: 'Parda', rel: 70, vivo: true, papel: 'Mãe' }], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const el = id => elements.get(id);
  const topo = () => api.Q[0];
  // clica numa opção do diálogo do topo da fila, por regex do rótulo ou por índice
  const clicar = alvo => {
    const q = api.Q[0]; assert.ok(q, 'sem diálogo aberto');
    const i = typeof alvo === 'number' ? alvo : q.ch.findIndex(c => alvo.test(c[0]));
    assert.ok(i >= 0, 'opção ' + alvo + ' em: ' + q.ch.map(c => c[0]).join(' | '));
    assert.ok(!mc()[i].disabled, 'opção desabilitada: ' + q.ch[i][0]);
    return mc()[i].onclick();
  };
  const fechar = (max = 60) => { let n = 0; while (api.Q.length && n++ < max) { const i = api.Q[0].ch.findIndex((c, k) => !mc()[k]?.disabled && !/nova vida/i.test(c[0])); if (i < 0) break; mc()[i].onclick(); } };
  const npc = (a, gen = 'M', ex = {}) => Object.assign(api.prepararNPC({ ...api.person(gen, a, 1, 'Parda'), rel: 70 }, 'Amizade'), { confianca: 60, romance: 60 }, ex);
  return { ...api, mc, el, topo, clicar, fechar, npc };
}

const nomes = q => q.ch.map(c => c[0]).join(' | ');

// ---------------------------------------------------------------- combate

test('combate por turnos: barras de vida, turno, ataque, defesa e fuga', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  const n = j.npc(30, 'M', { rel: 30, conflito: true });
  p.colegas.push(n);
  j.iniciarCombate(n, false);
  const q = j.topo();
  assert.match(q.t, /Confronto · turno 1\/8/);
  assert.match(q.vis, /hpbar/);
  assert.match(q.vis, /Você/);
  assert.ok(q.vis.includes(n.n));
  assert.equal(q.ch.length, 6, 'quatro ataques, defesa e fuga');
  assert.match(q.ch[0][0], /% acerto.*dano.*crítico/);
  assert.ok(q.ch.some(c => /Defender-se/.test(c[0])) && q.ch.some(c => /Fugir/.test(c[0])));
  assert.match(q.x, /Dica/);
  // depois do golpe, o turno avança e a janela mostra o texto do golpe
  j.clicar(/Soco rápido/);
  assert.match(j.topo().t, /turno 2\/8/);
  assert.match(j.topo().vis, /Soco rápido/);
});

test('o adversário anuncia a intenção e a defesa amortece o golpe', () => {
  let comDef = 0, semDef = 0;
  for (let seed = 1; seed <= 150; seed++) {
    for (const defender of [true, false]) {
      const j = jogo({ age: 30, seed }), p = j.personagem();
      const n = j.npc(30, 'M', { rel: 30 }); p.colegas.push(n);
      j.iniciarCombate(n, false);
      assert.match(j.topo().x, /vem com o punho|recua o corpo|fecha a guarda/);
      j.clicar(defender ? /Defender-se/ : /Golpe forte/);
      const hpAtual = Number((j.topo()?.vis || '').match(/data-to="(\d+)"/)?.[1] ?? 100);
      if (defender) comDef += 100 - hpAtual; else semDef += 100 - hpAtual;
    }
  }
  assert.ok(comDef < semDef, `defender (${comDef}) deve custar menos energia que atacar (${semDef})`);
});

test('fugir de um confronto pode dar certo e encerra a briga', () => {
  let fugiu = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const j = jogo({ age: 30, seed }), p = j.personagem();
    const n = j.npc(30, 'M'); p.colegas.push(n);
    j.iniciarCombate(n, false);
    j.clicar(/Fugir/);
    if (p.combate.encerrados === 1) { fugiu++; assert.equal(n.vivo, true); assert.equal(j.Q.length, 0); }
  }
  assert.ok(fugiu > 10 && fugiu < 60, 'fugas ' + fugiu);
});

test('ficou mais fácil matar: nocaute abre a decisão final e a arma mata quase sempre', () => {
  let mortes = 0, poupados = 0, decisoes = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const j = jogo({ age: 30, seed }), p = j.personagem();
    const n = j.npc(30, 'M', { saude: 1, rel: 30 }); p.colegas.push(n);
    j.iniciarCombate(n, false);
    for (let t = 0; t < 8 && j.Q.length && !/Ele caiu/.test(j.topo().t) && n.vivo; t++) j.clicar(/Soco rápido/);
    if (j.Q.length && /Ele caiu/.test(j.topo().t)) {
      decisoes++;
      assert.ok(/Poupar/.test(nomes(j.topo())) && /Acabar/.test(nomes(j.topo())));
      if (seed % 2) { j.clicar(/Poupar/); assert.equal(n.vivo, true); poupados++; }
      else { j.clicar(/Acabar/); if (!n.vivo) { mortes++; assert.ok(j.estaPreso() || !p.vivo || p.log.at(-1).l.some(l => /legítima defesa/.test(l[0]))); } }
    }
  }
  assert.ok(decisoes > 30, 'decisões ' + decisoes);
  assert.ok(poupados > 10);
  assert.ok(mortes > decisoes / 2 - 12, 'mortes ' + mortes + ' de ' + decisoes);
});

test('com arma o golpe é letal e o botão aparece só para quem tem arma', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  const n = j.npc(30, 'M', { saude: 1 }); p.colegas.push(n);
  j.iniciarCombate(n, false);
  assert.ok(!j.topo().ch.some(c => /Usar a arma/.test(c[0])));
  const a = jogo({ age: 30, extra: { armas: { legal: 1, ilegal: 0, treino: 0 } } }); const m = a.npc(30, 'M', { saude: 1 }); a.personagem().colegas.push(m);
  a.iniciarCombate(m, false);
  assert.equal(a.topo().ch.length, 7);
  assert.ok(a.topo().ch.some(c => /Usar a arma/.test(c[0])));
  let mortes = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const k = jogo({ age: 30, seed, extra: { armas: { legal: 1, ilegal: 0, treino: 0 } } }), q = k.personagem();
    const r = k.npc(30, 'M', { saude: 1 }); q.colegas.push(r);
    k.iniciarCombate(r, false);
    k.clicar(/Usar a arma/);
    if (!r.vivo) mortes++;
  }
  assert.ok(mortes > 35, 'mortes com arma ' + mortes);
});

test('brigas entre irmãos e entre crianças nunca matam', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const j = jogo({ age: 30, seed, extra: { armas: { legal: 1, ilegal: 0, treino: 0 } } }), p = j.personagem();
    const irmao = j.npc(32, 'M', { saude: 1, papel: 'Irmão', rel: 40 }); p.familia = [irmao];
    j.iniciarCombate(irmao, false);
    for (let t = 0; t < 9 && j.Q.length && p.vivo && /Confronto|Ele caiu/.test(j.topo().t); t++) {
      if (/Ele caiu/.test(j.topo().t)) assert.fail('irmão não pode ter o golpe final');
      const i = j.topo().ch.findIndex(c => /Usar a arma|Golpe forte/.test(c[0])); j.clicar(i);
    }
    j.fechar();
    assert.equal(irmao.vivo, true, 'irmão vivo (seed ' + seed + ')');
    assert.ok(!j.estaPreso());
  }
  for (let seed = 1; seed <= 100; seed++) {
    const j = jogo({ age: 9, seed }), p = j.personagem();
    const bebe = j.npc(1, 'M', { papel: 'Irmão' }), irmao = j.npc(8, 'F', { papel: 'Irmã', saude: 1 }); p.familia = [bebe, irmao];
    assert.equal(j.alvoCombate(bebe, 'fam'), false, 'bebê nunca é alvo');
    assert.equal(j.alvoCombate(j.npc(3, 'M'), 'fam'), false, 'criança de 3 anos não briga');
    j.iniciarCombate(irmao, false);
    assert.match(j.topo().t, /Brigar com/);
    assert.ok(j.topo().ch.some(c => /Empurrão/.test(c[0])) && j.topo().ch.some(c => /Cabeçada/.test(c[0])));
    for (let t = 0; t < 8 && j.Q.length && /Brigar com/.test(j.topo().t); t++) j.clicar(/Cabeçada/);
    j.fechar();
    assert.equal(irmao.vivo, true);
    assert.ok(!j.estaPreso(), 'criança não vai para a prisão');
  }
  const adulto = jogo({ age: 40 });
  assert.equal(adulto.alvoCombate(adulto.npc(2, 'M'), 'fil'), false);
});

test('qualquer coisa que irrite libera a opção de brigar', () => {
  const j = jogo({ age: 15 });
  const base = [['Ignorar', () => 'ok'], ['Contar para a professora', () => 'ok']];
  const com = j.comOpcaoBriga('Zoeira na escola', 'Um colega começou a zoar você todo dia.', base);
  assert.equal(com.length, 3);
  assert.match(com[2][0], /briga/i);
  com[2][1]();
  assert.match(j.topo().t, /Brigar com/);
  // não duplica quando já existe a opção, nem aparece em situações de luto
  const j2 = jogo({ age: 15 });
  assert.equal(j2.comOpcaoBriga('Zoeira', 'Um colega zoou você.', [['Revidar no recreio', () => '']]).length, 1);
  assert.equal(j2.comOpcaoBriga('Velório', 'Seu avô morreu e um parente te provocou.', base).length, 2);
  assert.equal(j2.comOpcaoBriga('Passeio', 'Um dia de sol no parque.', base).length, 2);
  // chega pelo ask()
  const j3 = jogo({ age: 25 });
  j3.ask('Fila do banco', 'Alguém furou a fila e ainda te encarou.', [['Esperar', () => 'ok']]);
  assert.ok(j3.topo().ch.some(c => /Partir para a briga/.test(c[0])), nomes(j3.topo()));
  j3.clicar(/Partir para a briga/);
  assert.match(j3.topo().t, /Confronto/);
  assert.match(j3.topo().vis, /O provocador/);
});

test('menor de idade que fere feio pode ir para a internação, mas briga leve não', () => {
  let internados = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const j = jogo({ age: 15, seed }), p = j.personagem();
    const n = j.npc(15, 'M', { saude: 100 }); p.colegas.push(n);
    j.iniciarCombate(n, false);
    for (let t = 0; t < 8 && j.Q.length && /Brigar com/.test(j.topo().t); t++) j.clicar(/Cabeçada/);
    j.fechar();
    if (j.estaPreso()) { internados++; assert.equal(p.prisao.internado, true); }
    assert.equal(n.vivo, true);
  }
  assert.ok(internados < 60, 'internados ' + internados);
});

// ---------------------------------------------------------------- prisão em grade

test('o mapa da fuga e o da oficina sempre têm solução', () => {
  const j = jogo({ age: 30 });
  for (let seed = 1; seed <= 40; seed++) {
    j.personagem().seed = seed * 31;
    for (const modo of ['fuga', 'tarefa']) {
      const m = j.gerarMapa(modo);
      assert.equal(m.t.length, j.LARG_MAPA * j.ALT_MAPA);
      assert.ok(j.mapaGanhavel(m), modo + ' seed ' + seed);
      assert.ok(m.itens.length >= 1 && m.t[m.ini.p] !== '#' && m.t[m.ini.g] !== '#' && m.ini.p !== m.ini.g);
    }
  }
});

test('o policial persegue pelo caminho mais curto, uma casa por turno', () => {
  const j = jogo({ age: 30 });
  const m = { t: Array(49).fill('.') };
  assert.equal(j.passoGuarda(m, 0, 6), 1);
  assert.equal(j.passoGuarda(m, 48, 42), 47);
  m.t[1] = '#'; m.t[8] = '.';
  assert.equal(j.passoGuarda(m, 0, 2), 7, 'contorna a parede');
  assert.equal(j.passoGuarda(m, 5, 5), 5);
});

test('fuga em grade: botões do mapa, chave, portão e resultado de sucesso', () => {
  let venceu = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const j = jogo({ age: 30, seed }), p = j.personagem();
    j.recolherPrisao(4, 'Teste');
    assert.equal(j.executarAcao('prisao:fuga'), true);
    const q = j.topo();
    assert.equal(q.mapa, 7);
    assert.equal(q.ch.length, 49 + 2, 'grade 7x7 mais corrida e desistir');
    assert.match(q.t, /Fuga · turno 1\//);
    assert.match(q.vis, /Chave/);
    assert.ok(q.ch.slice(0, 49).some(c => c[2] === false), 'há casas para onde andar');
    assert.ok(q.ch.slice(0, 49).some(c => /👮/.test(c[3])) && q.ch.slice(0, 49).some(c => /🏃/.test(c[3])), 'jogador e policial no mapa');
    // joga com uma busca (mesmas regras do jogo) até vencer
    let guard = 0;
    while (j.Q.length && /Fuga ·/.test(j.topo().t) && guard++ < 30) {
      const alvos = j.topo().ch.slice(0, 49).map((c, i) => [c, i]).filter(([c]) => c[2] === false);
      // heurística: prefere casas com 🔑, depois 🚪, depois a que mais se afasta do policial
      const pol = j.topo().ch.slice(0, 49).findIndex(c => /👮/.test(c[3]));
      const d = (a, b) => Math.abs(a % 7 - b % 7) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7));
      const chave = j.topo().ch.slice(0, 49).findIndex(c => /🔑/.test(c[3])), porta = j.topo().ch.slice(0, 49).findIndex(c => /🚪/.test(c[3]));
      const meta = chave >= 0 ? chave : porta;
      alvos.sort((x, y) => (d(x[1], meta) - d(y[1], meta)) || (d(y[1], pol) - d(x[1], pol)));
      j.clicar(alvos[0][1]);
    }
    if (p.prisao.foragido) { venceu++; assert.equal(p.prisao.fugas, 1); assert.ok(p.prisao.historico.some(h => h.tipo === 'Fuga')); assert.equal(j.estaPreso(), false); }
  }
  assert.ok(venceu >= 1, 'a fuga deve ser possível pelos botões');
});

test('ser pego na fuga aumenta a pena, derruba a disciplina e machuca', () => {
  const j = jogo({ age: 30, seed: 5 }), p = j.personagem();
  j.recolherPrisao(4, 'Teste');
  const antes = { pena: p.prisao.restantes, disc: p.prisao.disciplina, sau: p.s.sau };
  j.executarAcao('prisao:fuga');
  // fica andando para o mesmo lugar até o policial alcançar ou o tempo acabar
  let guard = 0;
  while (j.Q.length && /Fuga ·/.test(j.topo().t) && guard++ < 40) {
    const ch = j.topo().ch.slice(0, 49), pol = ch.findIndex(c => /👮/.test(c[3]));
    const d = (a, b) => Math.abs(a % 7 - b % 7) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7));
    const alvos = ch.map((c, i) => [c, i]).filter(([c]) => c[2] === false).sort((x, y) => d(x[1], pol) - d(y[1], pol));
    j.clicar(alvos[0][1]);
  }
  assert.equal(p.prisao.foragido, false);
  assert.ok(p.prisao.restantes > antes.pena, 'pena aumentou');
  assert.ok(p.prisao.disciplina < antes.disc);
  assert.ok(p.s.sau < antes.sau);
  assert.ok(p.prisao.historico.some(h => h.tipo === 'Tentativa frustrada'));
});

test('desistir da fuga não custa pena', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  j.recolherPrisao(4, 'Teste'); j.executarAcao('prisao:fuga');
  j.clicar(/Desistir da fuga/);
  assert.equal(p.prisao.restantes, 4);
  assert.ok(p.prisao.historico.some(h => h.tipo === 'Desistência'));
});

test('oficina da prisão: minijogo de recolher peças com remição possível', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  j.recolherPrisao(5, 'Teste');
  assert.ok(j.ACTS().some(a => a.k === 'prisao:oficina'));
  assert.equal(j.executarAcao('prisao:oficina'), true);
  assert.match(j.topo().t, /Oficina · turno 1\//);
  assert.match(j.topo().vis, /peça/);
  j.clicar(/Desistir do trabalho/);
  assert.equal(j.Q.length, 0);
});

test('menor de idade vai para a internação, não para a prisão, e sai aos 18', () => {
  const j = jogo({ age: 15 }), p = j.personagem();
  j.recolherPrisao(5, 'Teste');
  assert.equal(j.estaPreso(), true);
  assert.equal(p.prisao.internado, true);
  assert.equal(p.prisao.restantes, 3, 'no máximo 3 anos');
  assert.equal(p.prisao.entradas, 0, 'não conta como entrada de adulto');
  assert.ok(p.prisao.historico.some(h => h.tipo === 'Internação'));
  assert.ok(!p.prisao.historico.some(h => h.tipo === 'Entrada na prisão'));
  assert.match(j.occ(), /internação/i);
  assert.ok(p.log.at(-1).l.some(l => /Fundação Casa|FEBEM/.test(l[0])));
  const acoes = j.ACTS();
  assert.ok(acoes.every(a => a.k.startsWith('prisao:')));
  assert.ok(acoes.some(a => a.k === 'prisao:oficina') && acoes.some(a => a.k === 'prisao:fuga'));
  assert.ok(!acoes.some(a => /facção/i.test(a.grp)), 'menor não fecha com facção');
  p.age = 18;
  j.anoPrisao();
  assert.equal(j.estaPreso(), false, 'a medida acaba na maioridade');
  assert.equal(p.prisao.internado, false);
  const adulto = jogo({ age: 22 });
  adulto.recolherPrisao(5, 'Teste');
  assert.equal(adulto.personagem().prisao.internado, false);
  assert.equal(adulto.personagem().prisao.restantes, 5);
});

test('ato infracional: primeira vez é medida em meio aberto, reincidência vira internação', () => {
  const j = jogo({ age: 16, seed: 3 }), p = j.personagem();
  let internou = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const k = jogo({ age: 16, seed }); k.atoInfracional('Teste');
    if (k.estaPreso()) internou++;
  }
  assert.ok(internou > 15 && internou < 55, 'internou ' + internou + ' de 100');
  p.prisao.internacoes = 1; j.atoInfracional('Outra vez');
  assert.equal(j.estaPreso(), true);
});

test('internação tem eventos próprios', () => {
  const j = jogo({ age: 15 }), p = j.personagem();
  j.recolherPrisao(3, 'Teste');
  j.anoPrisao();
  assert.match(j.topo().t, /Internação ·/);
  j.fechar();
  assert.equal(p.prisao.restantes, 2);
});

// ---------------------------------------------------------------- fuga de estado

test('quem foge de uma facção rival corre mais risco em estado dominado por ela', () => {
  const j = jogo({ age: 30 });
  j.entrarCrime('cdm'); // Comando Vermelho
  const seguro = j.riscoFuga('N', 'Amazonas', 'cdm'); // o CV é mais forte lá do que o PCC
  const rival = j.riscoFuga('SE', 'São Paulo', 'cdm'); // o PCC manda em São Paulo
  assert.ok(rival.domina.includes('fb'), 'o PCC domina São Paulo');
  assert.ok(rival.risco > seguro.risco + .1, `${rival.risco} deve passar de ${seguro.risco}`);
  assert.equal(seguro.domina.length, 0);
  assert.ok(j.riscoFuga('SE', 'Rio de Janeiro', 'cdm').domina.some(k => ['tcp', 'ada'].includes(k)), 'TCP e ADA mandam em partes do Rio');
  // jurado de morte no estado aumenta ainda mais
  j.personagem().crime.jurado = 'fb';
  assert.ok(j.riscoFuga('SE', 'São Paulo', 'cdm').risco > rival.risco);
  // quem nunca foi de facção não corre esse risco
  const limpo = jogo({ age: 30 });
  assert.equal(limpo.riscoFuga('SE', 'Rio de Janeiro', null).hostis.length, 0);
  assert.ok(limpo.riscoFuga('SE', 'Rio de Janeiro', null).risco <= .03);
});

test('fugir da polícia: aparece quando há calor, mantém a vida e dá recomeço', () => {
  const j = jogo({ age: 30, uf: 'Pernambuco', reg: 'NE', cid: 'Recife' }), p = j.personagem();
  j.entrarCrime('cdm');
  assert.equal(j.procuradoPolicia(), false);
  assert.equal(j.executarCrime('crime:fugir'), false);
  p.crime.calor = 70;
  assert.equal(j.procuradoPolicia(), true);
  assert.match(j.renderCrime(), /Fugir da polícia para outro estado/);
  assert.equal(j.executarCrime('crime:fugir'), true);
  assert.match(j.topo().t, /Para onde fugir/);
  assert.match(j.topo().x, /rival/);
  assert.ok(j.topo().ch.some(c => /Desistir/.test(c[0])), 'quem foge por vontade pode desistir');
  j.clicar(/Sul/);
  assert.match(nomes(j.topo()), /Santa Catarina/);
  j.clicar(/Santa Catarina/);
  j.clicar(/capital/i);
  assert.equal(p.uf, 'Santa Catarina');
  assert.ok(p.vivo);
  assert.ok(p.crime.calor < 30, 'calor despenca depois da fuga');
  assert.equal(p.crime.flags.fugitivo, j.year());
  assert.match(j.topo().t, /Recomeço/);
  j.clicar(/bicos/);
  assert.ok(p.vivo && j.Q.length === 0);
});

test('o rótulo do estado mostra o risco de facção rival', () => {
  const j = jogo({ age: 30, uf: 'Pernambuco', reg: 'NE', cid: 'Recife' });
  j.entrarCrime('cdm'); j.personagem().crime.calor = 80;
  j.executarCrime('crime:fugir');
  j.clicar(/Sudeste/);
  const sp = j.topo().ch.find(c => /São Paulo/.test(c[0]));
  assert.match(sp[0], /PCC manda aí: \d+% de risco de ser morto/);
  assert.equal(j.topo().ch.filter(c => /risco de ser morto/.test(c[0])).length >= 2, true);
});

test('em território rival morre bem mais gente do que em estado seguro', () => {
  const mortes = (reg, uf, cap) => {
    let n = 0;
    for (let seed = 1; seed <= 250; seed++) {
      const j = jogo({ age: 30, seed, uf: 'Pernambuco', reg: 'NE', cid: 'Recife' }), p = j.personagem();
      j.entrarCrime('cdm'); p.crime.calor = 80;
      j.executarCrime('crime:fugir');
      const ri = reg === 'SE' ? /Sudeste/ : /Norte/;
      j.clicar(ri); j.clicar(new RegExp(uf)); j.clicar(/capital/i);
      if (!p.vivo) n++;
      else j.fechar();
    }
    return n;
  };
  const rival = mortes('SE', 'São Paulo'), seguro = mortes('N', 'Amazonas');
  assert.ok(rival > seguro * 2 && rival > 20, `rival ${rival} x seguro ${seguro}`);
  assert.ok(seguro < 40);
  assert.ok(rival < 250, 'a vida continua em boa parte dos casos');
});

test('flagrante tem a opção de largar tudo e fugir de estado', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  j.entrarCrime('fb'); p.crime.calor = 40;
  j.flagrante();
  assert.ok(j.topo().ch.some(c => /fugir para outro estado/.test(c[0])));
  let fugiu = 0, preso = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const k = jogo({ age: 30, seed }), q = k.personagem();
    k.entrarCrime('fb'); q.crime.calor = 40;
    k.flagrante(); k.clicar(/fugir para outro estado/);
    if (/Para onde fugir/.test(k.topo()?.t || '')) fugiu++; else if (k.estaPreso()) preso++;
  }
  assert.ok(fugiu > 15 && preso > 3, `fugiu ${fugiu}, preso ${preso}`);
});

test('foragido que muda de estado é recapturado com menos frequência', () => {
  const taxa = fuga => {
    let n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const j = jogo({ age: 30, seed }), p = j.personagem();
      j.recolherPrisao(5, 'Teste'); p.prisao.foragido = true; p.prisao.restantes = 5; p.prisao.fugaEstado = fuga ? j.year() : 0;
      if (j.checarRecaptura()) n++;
    }
    return n / 300;
  };
  assert.ok(taxa(true) < taxa(false) - .15);
});

test('a polícia pode alcançar o fugitivo depois de alguns anos', () => {
  let capturas = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const j = jogo({ age: 30, seed }), p = j.personagem();
    p.crime.flags.fugitivo = j.year() - 1;
    j.capturaFugitivo();
    if (j.Q.length) capturas++;
  }
  assert.ok(capturas > 3 && capturas < 50, 'capturas ' + capturas);
  const velho = jogo({ age: 30 }); velho.personagem().crime.flags.fugitivo = velho.year() - 6; velho.capturaFugitivo();
  assert.equal(velho.Q.length, 0);
  assert.equal(velho.personagem().crime.flags.fugitivo, 0);
});

// ---------------------------------------------------------------- o morro

const chefe = (age = 30, cargo = 5, extra = {}) => {
  const j = jogo({ age, ...extra }), p = j.personagem();
  j.entrarCrime('cdm'); p.crime.cargo = cargo; p.crime.respeito = 60; j.morro();
  return j;
};

test('subir o morro: as ações aparecem por cargo e menores ficam de fora', () => {
  const j = chefe(30, 2);
  const chaves = () => j.ACOES_CRIME.filter(a => a.ok(j.personagem().crime)).map(a => a.k);
  assert.ok(!chaves().includes('armas'));
  j.personagem().crime.cargo = 3;
  assert.ok(chaves().includes('armas') && !chaves().includes('boca'));
  j.personagem().crime.cargo = 4;
  assert.ok(chaves().includes('boca'));
  assert.ok(!chaves().includes('gestao'), 'gestão só depois de ter uma boca');
  j.personagem().crime.morro.bocas = 1;
  const c = chaves();
  assert.ok(c.includes('gestao') && c.includes('negociar') && c.includes('expandir'));
  assert.match(j.renderCrime(), /Subir o morro/);
  const menor = jogo({ age: 16 }); menor.entrarCrime('cdm'); menor.personagem().crime.cargo = 3;
  assert.ok(!menor.ACOES_CRIME.filter(a => a.ok(menor.personagem().crime)).some(a => ['armas', 'boca', 'gestao', 'expandir'].includes(a.k)));
});

test('comprar armamento: preço, limites, poder de fogo e negociação com desconto', () => {
  const j = chefe(30, 4), p = j.personagem();
  assert.equal(j.armado(), false);
  assert.equal(j.executarCrime('crime:armas'), true);
  assert.match(j.topo().t, /Comprar armamento/);
  const m0 = p.m;
  j.clicar(/Pistola/);
  assert.equal(p.crime.morro.armas.pistola, 1);
  assert.equal(j.poderMorro(), 2);
  assert.ok(m0 - p.m >= 3999);
  assert.equal(j.armado(), true, 'ter arma do morro conta como armado');
  j.fechar();
  // negociar: o fornecedor aceita desconto e a loja reabre mais barata
  j.executarCrime('crime:armas');
  j.clicar(/Negociar o preço/);
  assert.match(j.topo().t, /Negociação · rodada 1\/5/);
  for (let r = 0; r < 4; r++) j.clicar(/desconto pequeno/);
  j.clicar(/Fechar agora/);
  assert.match(j.topo().t, /Comprar armamento/);
  assert.match(j.topo().x, /Negociação: você pagou/);
  const preco = Number(String(j.topo().ch[0][0]).match(/R\$\s*([\d.]+)/)[1].replace('.', ''));
  assert.ok(preco < 4000, 'preço negociado ' + preco);
  assert.ok(p.crime.morro.hab.negociacao > 10, 'negociar treina a habilidade');
  // limite por tipo e saldo
  j.clicar(/Sair sem comprar/);
  p.crime.morro.armas.pistola = 6;
  j.executarCrime('crime:armas');
  assert.equal(j.mc()[0].disabled, true);
  j.clicar(/Sair sem comprar/);
});

test('boca de fumo: compra, limite por cargo e renda anual', () => {
  const j = chefe(30, 4), p = j.personagem();
  j.executarCrime('crime:boca');
  assert.match(j.topo().t, /boca de fumo/);
  const m0 = p.m; j.clicar(/Fechar negócio/);
  assert.equal(p.crime.morro.bocas, 1);
  assert.ok(m0 - p.m >= 45000);
  assert.ok(j.rendaBocas() > 20000);
  j.fechar();
  const antes = p.m; p.crime.calor = 0;
  j.anoCrime(); j.fechar();
  assert.ok(p.m > antes + 20000, 'a boca rende no ano');
  p.crime.morro.bocas = 2;
  assert.match(j.ACOES_CRIME.find(a => a.k === 'boca').dis(), /Limite/);
});

test('minijogo de gestão de estoque e caixa: quatro rodadas, treino e lucro', () => {
  const j = chefe(30, 4), p = j.personagem();
  p.crime.morro = { ...p.crime.morro, bocas: 1 };
  assert.equal(j.executarCrime('crime:gestao'), true);
  assert.match(j.topo().t, /Gestão da boca · rodada 1\/4/);
  assert.match(j.topo().vis, /Estoque/);
  assert.match(j.topo().vis, /Caixa/);
  const g0 = p.crime.morro.hab.gestao, m0 = p.m;
  for (let r = 1; r <= 4; r++) { assert.match(j.topo().t, new RegExp('rodada ' + r + '/4')); j.clicar(/Repor pouco/); }
  assert.equal(j.Q.length, 0);
  assert.ok(p.crime.morro.hab.gestao > g0, 'gestão treinada');
  assert.ok(p.m >= m0);
  assert.ok(p.log.at(-1).l.some(l => /Lucro do ciclo/.test(l[0])));
  // quem repõe certo ganha mais do que quem nunca repõe
  const lucro = escolha => { let t = 0; for (let seed = 1; seed <= 25; seed++) { const k = chefe(30, 4, { seed }); k.personagem().crime.morro.bocas = 1; const m1 = k.personagem().m; k.executarCrime('crime:gestao'); for (let r = 0; r < 4; r++) { const q = k.topo(); const ok = c => !k.mc()[q.ch.indexOf(c)].disabled; k.clicar(q.ch.some(c => escolha.test(c[0]) && ok(c)) ? escolha : /Repor pouco|Não repor/); } t += k.personagem().m - m1; } return t; };
  assert.ok(lucro(/Repor o normal/) > lucro(/Não repor/));
});

test('minijogo de negociação: paciência, blefe e fechamento', () => {
  const j = chefe(30, 4), p = j.personagem();
  let fator = null;
  j.negociacao({ tipo: 'margem' }, f => { fator = f; });
  assert.match(j.topo().vis, /Paciência/);
  for (let i = 0; i < 6 && j.Q.length; i++) j.clicar(/desconto grande/);
  assert.equal(j.Q.length, 0);
  assert.ok(fator !== null && fator > 0 && fator <= 1.1, 'fator ' + fator);
  assert.ok(p.crime.morro.hab.negociacao >= 11);
  // cuidadoso paga menos que apressado que azeda a conversa
  const media = tipo => { let t = 0; for (let seed = 1; seed <= 40; seed++) { const k = chefe(30, 4, { seed }); let f = 1; k.negociacao({ tipo: 'armas' }, x => { f = x; }); for (let i = 0; i < 6 && k.Q.length; i++) k.clicar(tipo); t += f; } return t / 40; };
  assert.ok(media(/desconto médio/) < media(/Fechar agora/), 'quem negocia consegue desconto');
});

test('tiroteio usa o combate por turnos, treina o tiro e dá território', () => {
  let ganhou = 0, perdeu = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const j = chefe(30, 5, { seed }), p = j.personagem();
    p.crime.morro.bocas = 1; p.crime.morro.armas = { pistola: 3, fuzil: 2, colete: 2, radio: 1 };
    const t0 = p.crime.territorios, tiro0 = p.crime.morro.hab.tiro;
    assert.equal(j.ACOES_CRIME.find(a => a.k === 'expandir').dis(), '');
    j.expandirTerritorio();
    assert.match(j.topo().t, /Tiroteio · turno 1\/8/);
    assert.ok(j.topo().ch.some(c => /Proteger-se/.test(c[0])) && j.topo().ch.some(c => /Recuar/.test(c[0])));
    assert.match(j.topo().ch[0][0], /Disparo rápido/);
    for (let t = 0; t < 9 && j.Q.length && p.vivo && /Tiroteio/.test(j.topo().t); t++) j.clicar(/Tiro mirado/);
    if (!p.vivo) continue;
    assert.ok(p.crime.morro.hab.tiro > tiro0, 'tiro treinado');
    if (p.crime.territorios > t0) ganhou++; else perdeu++;
    j.fechar();
  }
  assert.ok(ganhou > 5 && perdeu > 5, `ganhou ${ganhou}, perdeu ${perdeu}`);
});

test('expandir exige poder de fogo e dinheiro', () => {
  const j = chefe(30, 5), p = j.personagem();
  p.crime.morro.bocas = 1;
  const a = j.ACOES_CRIME.find(x => x.k === 'expandir');
  assert.match(a.dis(), /Poder de fogo 0\/4/);
  p.crime.morro.armas.fuzil = 1; p.crime.morro.armas.pistola = 1;
  assert.equal(a.dis(), '');
  p.crime.territorios = 8; assert.match(a.dis(), /máximo/);
});

test('eventos do morro: rival na boca e estoque no vermelho', () => {
  const j = chefe(30, 4), p = j.personagem();
  p.crime.morro.bocas = 1;
  for (const id of ['invasao-boca', 'estoque-sumiu']) {
    const e = j.EVENTOS_CRIME.find(x => x.id === id);
    assert.ok(e && e.ok(p.crime), id);
    assert.ok(e.ch.length >= 3);
  }
  const k = chefe(30, 4); assert.ok(!k.EVENTOS_CRIME.find(x => x.id === 'invasao-boca').ok(k.personagem().crime), 'sem boca, sem invasão');
  const inv = j.EVENTOS_CRIME.find(x => x.id === 'invasao-boca');
  inv.ch[2][1]();
  assert.equal(p.crime.morro.bocas, 0);
});

test('simulação de anos no morro não quebra nada', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const j = chefe(26, 5, { seed }), p = j.personagem();
    p.crime.morro.bocas = 2; p.crime.morro.armas = { pistola: 2, fuzil: 1, colete: 1, radio: 1 };
    for (let ano = 0; ano < 8 && p.vivo; ano++) {
      p.age++;
      j.anoCrime();
      for (let g = 0; g < 80 && j.Q.length && p.vivo; g++) {
        const q = j.topo(), opcoes = q.ch.map((c, i) => i).filter(i => !j.mc()[i]?.disabled);
        if (!opcoes.length) break;
        j.mc()[opcoes[(seed + g) % opcoes.length]].onclick();
      }
      if (j.estaPreso()) { j.fechar(); p.prisao.restantes = 0; p.prisao.foragido = false; p.prisao.internado = false; }
    }
    assert.ok(Object.values(p.s).every(v => v >= 0 && v <= 100), 'seed ' + seed);
  }
});
