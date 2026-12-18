const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 30, seed = 7, g = 'M', m = 20000, extra = {} } = {}) {
  const elements = new Map();
  const props = new Map();
  const body = { dataset: {}, style: { setProperty: (k, v) => props.set(k, v), removeProperty: k => props.delete(k) }, append() {} };
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() { return element(); }, querySelectorAll: () => []
  });
  const document = { body, getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,sequestrar,emCativeiro,fimCativeiro,anoCativeiro,vendidoParaTrabalhoForcado,acoesCativeiro,executarCativeiro,executarAcao,
      FABRICAS,FINS_CATIVEIRO,chanceSequestro,abordagemSequestro,falsoSequestroVitima,propostaExterior,sequestroAleatorio,sorteioFixo,anoTraumaCativeiro,ageUp,openSheet,render,renderSheet,renderCativeiro,
      ALVOS_SEQ,NIVEIS_SEQ,bloqueioSequestrador,executarSequestrador,renderSequestrador,realizarSequestro,desfechoSequestro,presoSequestrador,anoSequestrador,
      registrarEstadoHud,estadoHudAtual,aplicarEstadoHud,ESTADOS_HUD,estaPreso,recolherPrisao,bloqueioMudanca,mudarEstado,escolherEstado,REG,die,explicarMorte,infoEvento,CAT_EV,occ,bloqueioEntrarCrime,bloqueioTempo,gastarTempo,migrate,pickEvents,localExibido,textoCativeiro,
      adquirirBem,assumirCargo,JOBS,M};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [{ n: 'Mae Souza', a: 60, g: 'F', cor: 'Parda', rel: 70, vivo: true, papel: 'Mãe' }], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 3, casaP: 0, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const fechar = (pref = /voltar para casa|continuar|desistir|seguir em frente/i) => {
    for (let g = 0; api.Q.length && g < 40; g++) {
      const bs = mc().filter(b => !b.disabled), b = bs.find(b => pref.test(b.textContent)) || bs[0];
      if (!b || /nova vida/i.test(b.textContent)) break; b.onclick();
    }
  };
  return { ...api, mc, clicar, fechar, props, body, elements, texto: () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent };
}

const espalhar = n => (Math.imul(n, 2654435761) >>> 0) || 1;

const comPosses = j => {
  const p = j.personagem();
  j.adquirirBem('carro', 40000, 40000, 'Compra');
  p.job = { n: 'Analista', sal: 6000, trilha: 'atendimento', nivel: 1 };
  return p;
};

// ---------- sequestro ----------
test('vítima de sequestro perde tudo, é levada para outra região e só adultos são levados', () => {
  const j = jogo({ m: 60000 });
  const p = comPosses(j);
  assert.ok(p.job && Object.keys(p.ativos).length >= 1);
  const r = j.sequestrar();
  assert.ok(Array.isArray(r));
  assert.equal(j.emCativeiro(), true);
  assert.equal(p.cativeiro.tipo, 'sequestro');
  assert.equal(p.m, 0);
  assert.equal(p.job, null, 'emprego ficou para trás');
  assert.equal(Object.keys(p.ativos).length, 0, 'bens ficaram para trás');
  assert.notEqual(p.cativeiro.local.reg, 'NE', 'levado para longe: outra região');
  assert.ok(p.cativeiro.perdeu.dinheiro >= 19999 && p.cativeiro.perdeu.contatos >= 1);
  assert.match(j.localExibido(), /Cativeiro/);
  assert.match(j.occ(), /Sequestrad/);
  assert.equal(j.sequestrar(), false, 'não dá para ser sequestrado duas vezes ao mesmo tempo');
  const menor = jogo({ age: 17 });
  assert.equal(menor.sequestrar(), false, 'menor de idade nunca é sequestrado');
  assert.equal(menor.chanceSequestro(), 0);
  assert.equal(jogo({ age: 12 }).chanceSequestro(), 0);
});

test('sequestro é raro e a chance sobe com patrimônio, mandato e fama', () => {
  const j = jogo({ m: 1000 });
  const base = j.chanceSequestro();
  assert.ok(base > 0 && base <= 0.01, 'base ' + base);
  const p = j.personagem();
  p.caixaCent = 800000000; p.m = 8000000; p.cls = 3;
  assert.ok(j.chanceSequestro() > base);
  assert.ok(j.chanceSequestro() <= 0.03);
  p.sequestros.push({ ano: 2040 });
  assert.ok(j.chanceSequestro() < 0.03);
});

test('abordagem na rua: escapar corre sem sequestro, obedecer leva ao cativeiro', () => {
  let escapou = 0, levado = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const j = jogo({ seed: espalhar(seed) });
    j.abordagemSequestro();
    j.clicar(/correr/);
    if (j.emCativeiro()) levado++; else escapou++;
  }
  assert.ok(escapou > 0 && levado > 0, 'correr às vezes funciona e às vezes não');
  const k = jogo();
  k.abordagemSequestro();
  k.clicar(/obedecer/i);
  assert.equal(k.emCativeiro(), true);
  assert.equal(k.Q.length, 0);
});

test('golpe do falso sequestro e proposta de emprego no exterior não levam ninguém (a menos que se aceite a armadilha)', () => {
  const j = jogo({ m: 20000 });
  assert.equal(j.falsoSequestroVitima(), true);
  assert.match(j.texto(), /sequestrou Mae/);
  j.clicar(/Fazer o Pix/);
  const p = j.personagem();
  assert.ok(p.m < 20000, 'quem paga perde dinheiro');
  assert.equal(j.emCativeiro(), false);
  const k = jogo();
  k.propostaExterior();
  k.clicar(/Pesquisar a agência/);
  assert.equal(k.emCativeiro(), false);
  let presos = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const x = jogo({ seed: espalhar(seed) });
    x.propostaExterior(); x.clicar(/Aceitar a vaga/);
    if (x.emCativeiro()) { presos++; assert.equal(x.personagem().cativeiro.tipo, 'escravidao'); assert.ok(x.personagem().cativeiro.fabrica); }
  }
  assert.ok(presos > 0, 'a vaga falsa pode virar trabalho escravo');
});

test('as quatro saídas do cativeiro: polícia, resgate da família, fuga e fiscais do trabalho', () => {
  const casos = ['policia', 'resgate', 'fuga', 'fiscais'];
  for (const como of casos) {
    const j = jogo({ m: 5000 });
    const p = j.personagem();
    j.sequestrar();
    if (como === 'fiscais') j.vendidoParaTrabalhoForcado('o aliciador');
    j.fechar();
    const relAntes = p.pais[0].rel;
    j.fimCativeiro(como);
    assert.equal(p.cativeiro, null, como);
    assert.equal(j.emCativeiro(), false);
    assert.equal(p.sequestros.length, 1);
    assert.equal(p.sequestros[0].desfecho, como);
    assert.ok(p.traumaCativeiro >= 2);
    if (como === 'fiscais') assert.ok(p.m >= 1518 * 3, 'seguro-desemprego do trabalhador resgatado');
    if (como === 'resgate') assert.ok(p.pais[0].rel >= relAntes, 'a família que pagou fica mais perto');
    assert.match(j.texto(), /Para onde você vai agora/);
    j.fechar(/voltar para casa/i);
    assert.equal(j.Q.length, 0);
    assert.equal(p.reg, 'NE', 'voltou para casa');
  }
});

test('depois da liberdade dá para recomeçar em outro estado: a realocação continua permitindo escolher', () => {
  const j = jogo({ m: 5000 });
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  j.fimCativeiro('fuga');
  j.clicar(/Recomeçar em outro estado/);
  assert.match(j.texto(), /Escolha a região/);
  j.clicar(/Sul/);
  j.clicar(/Rio Grande do Sul/);
  j.clicar(/Na capital/);
  assert.equal(p.uf, 'Rio Grande do Sul');
  // e a mudança normal de estado segue funcionando para quem está livre
  const k = jogo({ m: 9000 });
  assert.equal(k.bloqueioMudanca(), '');
  k.sequestrar();
  assert.match(k.bloqueioMudanca(), /cativeiro/);
});

test('o sequestro termina: ano a ano o cativeiro acaba em libertação, venda para a fábrica ou morte', () => {
  const desfechos = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const j = jogo({ seed: espalhar(seed), age: 35 });
    const p = j.personagem();
    j.sequestrar(); j.fechar();
    let anos = 0;
    while (p.vivo && j.emCativeiro() && anos < 25) {
      j.fechar(); j.ageUp(); anos++;
    }
    j.fechar();
    assert.ok(!j.emCativeiro() || !p.vivo, 'seed ' + seed + ' ficou preso para sempre');
    if (!p.vivo) desfechos.add('morte'); else desfechos.add(p.sequestros.at(-1).desfecho);
  }
  assert.ok(desfechos.size >= 2, [...desfechos].join(','));
});

test('durante o cativeiro, as atividades normais ficam bloqueadas e as do cativeiro funcionam', () => {
  const j = jogo({ m: 5000 });
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  assert.equal(j.executarAcao('curso'), false);
  assert.equal(j.executarAcao('acad'), false);
  assert.equal(j.executarAcao('mudar'), false);
  const a = j.acoesCativeiro().map(x => x.k);
  assert.ok(a.includes('cat:observar') && a.includes('cat:fuga') && a.includes('cat:cuidar'));
  const antes = p.cativeiro.plano;
  assert.equal(j.executarAcao('cat:observar'), true);
  assert.ok(p.cativeiro.plano > antes);
  assert.equal(j.executarCativeiro('cat:observar'), false, 'só uma vez por ano');
  assert.equal(j.executarAcao('cat:ligar'), false, 'sem confiança dos captores não dá para ligar');
  // telas
  for (const aba of ['a', 'c', 'r', 's', 'p']) assert.ok(j.renderCativeiro(aba).length > 10, aba);
  assert.match(j.renderCativeiro('a'), /Preparo da fuga/);
  j.openSheet('a');
  assert.match(j.elements.get('acts').html, /data-k="cat:fuga"/);
});

test('fuga: com preparo a chance sobe; falhar traz castigo; tentativas repetidas podem levar à venda', () => {
  let fugas = 0, falhas = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const j = jogo({ seed: espalhar(seed) });
    const p = j.personagem();
    j.sequestrar(); j.fechar();
    p.cativeiro.plano = 90; p.cativeiro.vigia = 20;
    j.executarCativeiro('cat:fuga');
    j.clicar(/Tentar agora/);
    if (p.cativeiro) falhas++; else fugas++;
    j.fechar();
  }
  assert.ok(fugas > 0 && falhas > 0, `${fugas} fugas, ${falhas} falhas`);
});

// ---------- trabalho escravo ----------
test('trabalho escravo: fábrica de montadora fictícia, sem marcas reais, com rotina e saúde em queda', () => {
  const nomes = jogo().FABRICAS.map(f => f.n).join(' | ');
  assert.ok(jogo().FABRICAS.length >= 4);
  assert.doesNotMatch(html, /\bBYD\b|Geely|Dongfeng|\bSAIC\b|\bNIO\b|Xiaomi Auto|Great Wall/, 'nenhuma marca real');
  assert.match(nomes, /Montadora|Automotiva|Motores|Auto/);
  const j = jogo({ m: 3000 });
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  j.vendidoParaTrabalhoForcado('os captores'); j.fechar();
  const c = p.cativeiro;
  assert.equal(c.tipo, 'escravidao');
  assert.match(j.texto() + c.fabrica.n, /Montadora|Fábrica|Indústria|Grupo/);
  assert.match(j.localExibido(), /China/);
  assert.match(j.occ(), /trabalho escravo/i);
  assert.ok(c.divida >= 30000, 'dívida inventada');
  const sau = p.s.sau;
  j.ageUp();
  assert.ok(p.s.sau < sau, 'a saúde cai todo ano');
  assert.ok(j.Q.length >= 0);
});

test('trabalho escravo: registrar provas, ganhar rede, denunciar a fiscais e ser resgatado', () => {
  const j = jogo({ m: 3000 });
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  j.vendidoParaTrabalhoForcado('os captores'); j.fechar();
  const c = p.cativeiro;
  const den = j.acoesCativeiro().find(x => x.k === 'cat:denunciar');
  assert.equal(den.ok, false, 'sem provas nem rede, não dá para denunciar');
  c.evid = 40; c.rede = 40; c.vigia = 0;
  assert.equal(j.acoesCativeiro().find(x => x.k === 'cat:denunciar').ok, true);
  let ok = false;
  for (let i = 0; i < 12 && !ok; i++) {
    p.used = []; p.tempo.hoje = []; p.tempo.gastoDia = 0; p.tempo.gastoAno = 0;
    j.executarCativeiro('cat:denunciar');
    j.fechar();
    ok = c.denuncia > 0;
  }
  assert.ok(c.denuncia > 0, 'denúncia registrada');
  c.denuncia = 100;
  const m0 = p.m;
  j.ageUp();
  j.fechar();
  assert.equal(p.cativeiro, null, 'a operação dos fiscais libertou');
  assert.equal(p.sequestros.at(-1).desfecho, 'fiscais');
  assert.ok(p.m > m0 + 1518 * 3 - 1, 'seguro-desemprego e verbas rescisórias');
});

test('morrer no cativeiro explica a causa', () => {
  const j = jogo();
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  p.s.sau = 1;
  j.ageUp();
  assert.equal(p.vivo, false);
  assert.match(p.morte.causa, /cativeiro|trabalho forçado/);
  assert.match(p.morte.porque, /sequestro|trabalho escravo|privação/i);
});

test('eventos do cativeiro têm etiqueta própria', () => {
  const r = jogo().infoEvento('⛓️ Trabalho escravo', 'O supervisor mostrou a dívida inventada.');
  assert.equal(r.tag, 'Cativeiro');
});

// ---------- sequestrador ----------
test('a carreira de sequestrador só vale para adultos e só tem alvos adultos', () => {
  const j = jogo({ age: 17 });
  assert.match(j.bloqueioSequestrador(), /18/);
  assert.equal(j.executarSequestrador('seq-entrar'), false);
  for (const [k, a] of Object.entries(jogo().ALVOS_SEQ)) assert.ok(a.idade[0] >= 18, k + ' é adulto');
  assert.ok(!Object.keys(jogo().ALVOS_SEQ).some(k => /crian|menor|filho|adolesc/i.test(k)));
  const alvos = Object.values(jogo().ALVOS_SEQ).map(a => a.n).join(' ');
  assert.match(alvos, /Empresário/); assert.match(alvos, /Político/); assert.match(alvos, /falso sequestro/);
  assert.doesNotMatch(alvos, /crian/i);
  assert.match(jogo({ age: 30 }).renderSequestrador(), /nunca crianças|não permite escolher crianças/i);
});

test('planejar, estudar a rotina, montar a equipe e executar um sequestro', () => {
  const j = jogo({ age: 30, m: 500000 });
  const p = j.personagem();
  assert.equal(j.bloqueioSequestrador(), '');
  assert.equal(j.executarSequestrador('seq-entrar'), true);
  j.clicar(/Entrar nessa vida/);
  assert.equal(p.sequestrador.ativo, true);
  assert.equal(j.executarSequestrador('seq-planejar'), true);
  j.clicar(/Empresário/);
  const pl = p.sequestrador.plano;
  assert.ok(pl && pl.idade >= 18);
  assert.ok(p.m < 500000, 'o planejamento custa dinheiro');
  assert.equal(j.executarSequestrador('seq-executar'), false, 'sem preparo não executa');
  for (let i = 0; i < 3; i++) { p.used = p.used.filter(k => k !== 'crime:seq-vigiar' && k !== 'crime:seq-equipe'); p.tempo.hoje = []; p.tempo.gastoDia = 0; j.executarSequestrador('seq-vigiar'); j.executarSequestrador('seq-equipe'); }
  assert.ok(pl.prep >= 2 && pl.equipe >= 1);
  assert.match(j.renderSequestrador(), /crime:seq-executar/);
});

test('executar o sequestro termina em resgate pago, plano frustrado, prisão ou morte, nunca em dano a criança', () => {
  const resultados = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const j = jogo({ age: 30, seed: espalhar(seed), m: 500000 });
    const p = j.personagem();
    p.sequestrador.ativo = true;
    p.sequestrador.plano = { alvo: ['herdeiro', 'empresario', 'politico', 'falso'][seed % 4], nome: 'Fulano Alvo', idade: 45, prep: 3, equipe: 2, ano: 2030 + p.age, custo: 8000 };
    const antes = p.m;
    j.realizarSequestro();
    for (let g = 0; j.Q.length && g < 10; g++) {
      const bs = j.mc().filter(b => !b.disabled);
      if (/Pedir/.test(bs[0].textContent)) bs[seed % 3].onclick();
      else bs[seed % bs.length].onclick();
    }
    if (!p.vivo) resultados.add('morte');
    else if (j.estaPreso()) { resultados.add('prisao'); assert.ok(p.prisao.restantes >= 3 && p.prisao.restantes <= 18); }
    else if (p.m > antes) resultados.add('resgate');
    else resultados.add('frustrado');
    j.fechar();
  }
  for (const r of ['resgate', 'prisao', 'frustrado']) assert.ok(resultados.has(r), r + ' em ' + [...resultados].join(','));
});

test('prisão de sequestrador: reclusão longa e calor da polícia cai', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  p.sequestrador.ativo = true; p.sequestrador.calor = 80;
  const anos = j.presoSequestrador('Extorsão mediante sequestro', 9);
  assert.equal(anos, 9);
  assert.equal(j.estaPreso(), true);
  assert.equal(p.sequestrador.prisoes, 1);
  assert.ok(p.sequestrador.calor < 80);
});

test('sair da carreira e o calor esfria com o tempo', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  p.sequestrador.ativo = true; p.sequestrador.calor = 30;
  j.anoSequestrador();
  assert.ok(p.sequestrador.calor < 30);
  assert.equal(j.executarSequestrador('seq-sair'), true);
  assert.equal(p.sequestrador.ativo, false);
  assert.ok(p.sequestrador.saiu);
});

// ---------- HUD por estado ----------
test('HUD: o estado do personagem muda o tema da tela', () => {
  const j = jogo();
  const p = j.personagem();
  assert.equal(j.estadoHudAtual(), null, 'vida normal usa o tema padrão');
  p.s.sau = 8;
  assert.equal(j.estadoHudAtual().id, 'internado');
  p.s.sau = 80;
  p.prisao.restantes = 3;
  assert.equal(j.estadoHudAtual().id, 'preso');
  p.prisao.foragido = true;
  assert.equal(j.estadoHudAtual().id, 'foragido');
  p.prisao.restantes = 0; p.prisao.foragido = false;
  p.crime.faccao = 'cdm'; p.crime.cargo = 2; p.crime.guerra = { rival: 'tcp', ano: 2040 };
  assert.equal(j.estadoHudAtual().id, 'guerra');
  p.crime.faccao = null; p.crime.cargo = -1; p.crime.guerra = null;
  j.sequestrar();
  assert.equal(j.estadoHudAtual().id, 'sequestrado');
  j.vendidoParaTrabalhoForcado('os captores'); j.fechar();
  assert.equal(j.estadoHudAtual().id, 'escravizado');
  p.vivo = false;
  assert.equal(j.estadoHudAtual().id, 'fim');
});

test('HUD: aplicar o estado põe data-estado e as cores no body e limpa ao voltar ao normal', () => {
  const j = jogo();
  const p = j.personagem();
  assert.equal(j.aplicarEstadoHud(), '');
  assert.equal(j.body.dataset.estado, undefined);
  p.prisao.restantes = 2;
  assert.equal(j.aplicarEstadoHud(), 'preso');
  assert.equal(j.body.dataset.estado, 'preso');
  assert.match(j.props.get('--tela'), /^light-dark\(/);
  assert.ok(j.props.get('--verde') && j.props.get('--g') && j.props.get('--ouro'));
  p.prisao.restantes = 0;
  assert.equal(j.aplicarEstadoHud(), '');
  assert.equal(j.body.dataset.estado, undefined);
  assert.equal(j.props.size, 0, 'cores do estado anterior foram removidas');
});

test('HUD: a função é genérica e outras partes do jogo registram estados novos com prioridade', () => {
  const j = jogo();
  const p = j.personagem();
  const n = j.ESTADOS_HUD.length;
  j.registrarEstadoHud({ id: 'seita', pri: 85, nome: 'Na seita', ico: '🕯️', ok: () => !!p.flags.seita, cores: { tela: ['#eee', '#111'], verde: '#7e22ce' } });
  assert.equal(j.ESTADOS_HUD.length, n + 1);
  assert.equal(j.estadoHudAtual(), null);
  p.flags.seita = 1;
  assert.equal(j.estadoHudAtual().id, 'seita');
  p.prisao.restantes = 2;
  assert.equal(j.estadoHudAtual().id, 'preso', 'preso (90) vence seita (85)');
  j.registrarEstadoHud({ id: 'seita', pri: 99, nome: 'Na seita', ico: '🕯️', ok: () => true, cores: { verde: '#000' } });
  assert.equal(j.ESTADOS_HUD.length, n + 1, 'registrar de novo substitui');
  assert.equal(j.estadoHudAtual().id, 'seita');
  p.flags.seita = 0; p.prisao.restantes = 0;
  j.registrarEstadoHud({ id: 'seita', pri: 99, nome: 'x', ico: 'x', ok: () => { throw new Error('quebrou'); }, cores: {} });
  assert.equal(j.estadoHudAtual(), null, 'um estado com erro não derruba a tela');
  const ordem = j.ESTADOS_HUD.map(e => e.pri);
  assert.equal(JSON.stringify(ordem), JSON.stringify([...ordem].sort((a, b) => b - a)));
});

test('HUD: a tela mostra o estado e o local do cativeiro', () => {
  const j = jogo();
  j.sequestrar(); j.fechar();
  j.render();
  assert.match(j.elements.get('sub').textContent, /Sequestrad/);
  assert.match(j.elements.get('sub').textContent, /Cativeiro/);
  assert.equal(j.body.dataset.estado, 'sequestrado');
});

test('saves antigos ganham os campos novos sem perder nada', () => {
  const j = jogo();
  const p = j.personagem();
  delete p.cativeiro; delete p.sequestros; delete p.sequestrador; delete p.traumaCativeiro;
  j.migrate(p);
  assert.equal(p.cativeiro, null);
  assert.equal(p.sequestros.length, 0);
  assert.equal(p.sequestrador.ativo, false);
  assert.equal(p.traumaCativeiro, 0);
});

test('o evento raro de sequestro não consome o sorteio do jogo', () => {
  const j = jogo({ seed: 99 });
  const p = j.personagem();
  const seed = p.seed;
  j.sequestroAleatorio();
  j.sorteioFixo(1);
  assert.equal(p.seed, seed);
  const a = j.sorteioFixo(1), b = j.sorteioFixo(2);
  assert.ok(a >= 0 && a < 1 && a !== b);
});

test('trauma depois do cativeiro pesa por alguns anos e oferece terapia', () => {
  const j = jogo({ m: 20000 });
  const p = j.personagem();
  j.sequestrar(); j.fechar();
  j.fimCativeiro('policia'); j.fechar();
  assert.ok(p.traumaCativeiro > 0);
  const t = p.traumaCativeiro;
  j.anoTraumaCativeiro();
  assert.equal(p.traumaCativeiro, t - 1);
  assert.match(j.texto(), /marcas do cativeiro/i);
  j.clicar(/SUS/);
  assert.ok(p.traumaCativeiro <= t - 2);
});
