const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 25, g = 'F', m = 0, seed = 12345 } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', '').replace(/\nhot\?\.ready\?[^\n]*\n}/, `
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,acoesPessoa,executarRelacao,RELS,renderIntimo,executarIntimo,anoIntimo,
      diagnosticar,recolherPrisao,riscosEncontro,vidaDupla,suspeitaNoTrabalho,cargoExibido,rivalDe,FACCOES,PAT,anoArmas,eventoAssalto,armado,cargoMaxIdade,apreensaoMenor,eventoCrime,EVENTOS_CRIME,anoCrime,menorNoCrime,executarAssassinato,bloqueioAssassinato,alvosAssassinato,escolherAlvoAssassinato,planejarAssassinato,processoAgressao,anoJustica,precoMulta,alvoCombate,prepararNPC,person,proximoDia,consumar,LUGARES_INTIMOS,executarAcao,PATLUXO,anoLuxo,patrimonio,temCasaPropria,custoVida:typeof previsao==='function'?previsao:null,mensagemPicante,anoPolitica,requisitoCargo,filiar,executarPolitica,investigacaoJornal,operacaoPF,renderPolitica,recolherPrisao,CARGOS_POL,year,entrarCrime,executarCrime,anoCrime,renderCrime,flagrante,mudarEstado,faccaoPresente,naCrime,rendaCrime,bloqueioEntrarCrime,subirCargo,nomeCargoCrime,ACTS,bloqueioMudanca};
  }`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 50, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1
  });
  const mc = () => elements.get('mc')?.children || [];
  const clicar = re => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + mc().map(b => b.textContent).join(' | ')); b.onclick(); };
  const npc = (a, gen = 'M', extra = {}) => Object.assign(api.prepararNPC({ ...api.person(gen, a, 1, 'Parda'), rel: 70 }, 'Amizade'), { confianca: 60, romance: 60 }, extra);
  return { ...api, mc, clicar, npc, texto: () => elements.get('mt')?.textContent + ' ' + elements.get('mx')?.textContent };
}

const fecharTudo = j => { let g = 0; while (j.Q.length && g++ < 20) { const b = j.mc().find(b => !b.disabled && !/nova vida/i.test(b.textContent)); if (!b) break; b.onclick(); } };

test('dá para entrar no crime em qualquer idade, e cada região tem as suas facções', () => {
  for (const age of [6, 12, 17]) {
    const menor = jogo({ age });
    assert.equal(menor.bloqueioEntrarCrime(), '', 'idade ' + age);
    assert.equal(menor.executarCrime('crime:entrar'), true, 'idade ' + age);
  }
  const crianca = jogo({ age: 5 });
  assert.match(crianca.bloqueioEntrarCrime(), /6 anos/);
  assert.equal(crianca.executarCrime('crime:entrar'), false);
  const j = jogo({ age: 20 }); // Pernambuco, Nordeste
  assert.equal(j.bloqueioEntrarCrime(), '');
  assert.ok(j.faccaoPresente('cdm') && j.faccaoPresente('fb'), 'CV e PCC no Nordeste');
  assert.ok(!j.faccaoPresente('fm') && j.faccaoPresente('fm', 'NE', 'Ceará'), 'Guardiões do Estado só no Ceará');
  assert.ok(j.faccaoPresente('tcp', 'SE', 'Rio de Janeiro') && !j.faccaoPresente('tcp'), 'TCP só no Rio');
  assert.ok(!j.faccaoPresente('mil'), 'milícia só no Rio');
  assert.ok(j.faccaoPresente('mil', 'SE', 'Rio de Janeiro'));
  assert.ok(j.faccaoPresente('bdn', 'N', 'Amazonas') && !j.faccaoPresente('bf', 'N', 'Amazonas'));
});

test('entrar pela tela, ganhar a renda do ano e esquentar a polícia', () => {
  const j = jogo({ age: 20 });
  const p = j.personagem();
  assert.equal(j.executarCrime('crime:entrar'), true);
  j.clicar(/Comando Vermelho/);
  assert.equal(p.crime.faccao, 'cdm');
  assert.equal(j.nomeCargoCrime(), 'Olheira');
  p.crime.calor = 40; p.crime.apoio = 0; p.crime.respeito = 0;
  const antes = p.caixaCent;
  j.anoCrime(); fecharTudo(j);
  assert.ok(p.caixaCent > antes || !p.vivo || p.prisao.restantes > 0, 'renda do crime');
  assert.match(j.renderCrime(), /Calor da polícia/);
});

test('subir de cargo e o batismo da Família', () => {
  const j = jogo({ age: 25, g: 'M' });
  const p = j.personagem();
  j.entrarCrime('fb');
  j.subirCargo(); j.clicar(/Aceitar a subida/);
  assert.equal(j.nomeCargoCrime(), 'Avião');
  p.crime.cargo = 3;
  j.subirCargo();
  assert.match(j.texto(), /Batismo/);
  j.clicar(/Aceitar o batismo/);
  assert.equal(p.crime.batizado, true);
  j.subirCargo(); j.clicar(/Aceitar a subida/);
  assert.equal(j.nomeCargoCrime(), 'Gerente da boca');
  p.crime.cargo = 6;
  assert.equal(j.nomeCargoCrime(), 'Sintonia da quebrada');
});

test('flagrante: calado vai preso, delação vira jurado de morte', () => {
  const j = jogo({ age: 30 });
  const p = j.personagem();
  j.entrarCrime('cdm'); p.crime.cargo = 4;
  j.flagrante(); j.clicar(/não falar nada/);
  assert.ok(p.prisao.restantes >= 8);
  assert.equal(p.crime.prisoes, 1);
  assert.ok(j.naCrime(), 'continua na facção dentro da cadeia');
  const k = jogo({ age: 30 });
  const q = k.personagem();
  k.entrarCrime('cdm'); q.crime.cargo = 2;
  k.flagrante(); k.clicar(/delação/);
  assert.equal(q.crime.jurado, 'cdm');
  assert.ok(!k.naCrime());
  assert.equal(k.entrarCrime('cdm')[1], 'bad');
  assert.ok(!k.naCrime(), 'quem delatou não volta');
});

test('na cadeia, quem não é de facção pode fechar com a do pavilhão', () => {
  const j = jogo({ age: 22 });
  const p = j.personagem();
  j.recolherPrisao(3, 'Agressão');
  const item = j.ACTS().find(x => x.k === 'prisao:fechar');
  assert.ok(item, 'opção de fechar com a facção');
  item.fn();
  assert.ok(j.naCrime());
  assert.ok(j.ACTS().some(x => x.k === 'prisao:sintonia'));
});

test('dívida grande vira cobrança, e fugir abre a mudança de estado', () => {
  const j = jogo({ age: 28 });
  const p = j.personagem();
  j.entrarCrime('fm'); p.crime.cargo = 3; p.crime.divida = 10000000; p.crime.calor = 0;
  j.Q.length = 0;
  j.anoCrime();
  assert.match(j.texto(), /Cobrança/);
  j.clicar(/Fugir para outro estado/);
  assert.equal(p.crime.jurado, 'fm');
  assert.match(j.texto(), /Para onde fugir/);
  j.clicar(/^Sul/);
  j.clicar(/Rio Grande do Sul/);
  j.clicar(/Na capital/);
  assert.equal(p.uf, 'Rio Grande do Sul');
  assert.equal(p.cid, 'Porto Alegre');
  assert.equal(p.reg, 'S');
});

test('mudar de estado: perde o emprego comum, e a facção sem força fica para trás', () => {
  const j = jogo({ age: 30, m: 20000 });
  const p = j.personagem();
  j.entrarCrime('fm'); p.crime.cargo = 2;
  const r = j.mudarEstado('S', 2, false);
  assert.equal(p.uf, 'Paraná');
  assert.equal(p.cid, 'interior de Paraná');
  assert.ok(!j.naCrime(), 'os Guardiões do Estado não têm força no Sul');
  assert.match(r[0], /sem contato com a GDE/);
  const k = jogo({ age: 30, m: 20000 });
  k.personagem().pol.cargo = { k: 'vereador', inicio: 2055, fim: 2058 };
  assert.match(k.bloqueioMudanca(), /mandato/);
});

test('sair pela igreja tira do crime sem virar jurado', () => {
  const j = jogo({ age: 26 });
  const p = j.personagem();
  j.entrarCrime('cdm');
  assert.equal(j.executarCrime('crime:sair'), true);
  j.clicar(/igreja/);
  assert.ok(!j.naCrime());
  assert.equal(p.crime.jurado, null);
  assert.match(j.bloqueioEntrarCrime(), /igreja/);
});

test('briga entre crianças desde os 4 anos, sem processo nem prisão', () => {
  const j = jogo({ age: 5 });
  const irmao = j.npc(6, 'M', { disponivel: true });
  assert.ok(j.alvoCombate(irmao, 'fam'));
  const acao = j.acoesPessoa(irmao, 'fam').find(a => a[2] === 'combate');
  assert.ok(acao, 'a briga aparece nas ações');
  assert.equal(acao[0], 'Brigar');
  acao[1]();
  assert.match(j.Q[0].t, /Brigar com/);
  assert.ok(j.Q[0].ch.some(c => /Cabeçada/.test(c[0])));
  const golpe = j.Q[0].ch.find(c => /Empurrão/.test(c[0]));
  golpe[1]();
  assert.match(j.Q[0].t, /turno 2/, 'a briga segue por turnos');
  assert.ok(!j.alvoCombate(j.npc(35, 'F', { disponivel: true }), 'fam'), 'adulto não entra na briga infantil');
  assert.ok(!jogo({ age: 3 }).alvoCombate(irmao, 'fam'), 'com 3 anos ainda não');
  assert.ok(!j.alvoCombate(j.npc(1, 'F', { disponivel: true }), 'fam'), 'bebê nunca é alvo');
});

test('menor de idade pego no crime vai para a internação, não para a prisão', () => {
  const j = jogo({ age: 15 }), p = j.personagem();
  j.recolherPrisao(5, 'teste');
  assert.equal(p.prisao.restantes, 3, 'internação de no máximo 3 anos');
  assert.equal(p.prisao.internado, true);
  assert.equal(p.prisao.entradas, 0);
  assert.ok(p.prisao.historico.some(h => h.tipo === 'Internação'));
  const adulto = jogo({ age: 20 });
  adulto.recolherPrisao(5, 'teste');
  assert.equal(adulto.personagem().prisao.restantes, 5);
});

test('camisinha estoura em cerca de 20% das noites protegidas', () => {
  let estouros = 0; const n = 300;
  for (let seed = 1; seed <= n; seed++) {
    const j = jogo({ age: 25, g: 'F', seed: seed * 7919 });
    const par = j.npc(26, 'M');
    j.consumar(par, true, null, null);
    if (j.Q.some(q => q.t === 'A camisinha estourou!')) estouros++;
  }
  const taxa = estouros / n;
  assert.ok(taxa > 0.13 && taxa < 0.27, 'taxa de estouro ' + taxa);
});

test('camisinha estourada leva a gravidez em cerca de 80% dos casos quando não há outro método', () => {
  const j = jogo({ age: 25, g: 'F' });
  j.personagem().intimo.contracepcao = null;
  const par = j.npc(26, 'M');
  let grav = 0; const n = 1000;
  for (let i = 0; i < n; i++) if (j.riscosEncontro(par, false, true).some(r => r.tipo === 'grav')) grav++;
  assert.ok(grav / n > 0.74 && grav / n < 0.86, 'gravidez ' + grav / n);
  const antes = j.personagem().intimo.contracepcao;
  j.personagem().intimo.contracepcao = 'pilula';
  let comPilula = 0;
  for (let i = 0; i < n; i++) if (j.riscosEncontro(par, false, true).some(r => r.tipo === 'grav')) comPilula++;
  assert.ok(comPilula / n < 0.15, 'com pílula ' + comPilula / n);
  assert.equal(antes, null);
});

test('sem estouro, camisinha continua protegendo bem contra gravidez', () => {
  const j = jogo({ age: 25, g: 'F' });
  j.personagem().intimo.contracepcao = null;
  const par = j.npc(26, 'M');
  let grav = 0; const n = 2000;
  for (let i = 0; i < n; i++) if (j.riscosEncontro(par, true, false).some(r => r.tipo === 'grav')) grav++;
  assert.ok(grav / n < 0.02, 'gravidez com camisinha inteira ' + grav / n);
});

test('assassinato é só para adultos e contra adultos', () => {
  const menor = jogo({ age: 16 });
  assert.match(menor.bloqueioAssassinato(), /18 anos/);
  assert.equal(menor.executarCrime('crime:assassinato'), false);
  const j = jogo({ age: 30 }), p = j.personagem();
  assert.match(j.bloqueioAssassinato(), /ninguém adulto/i);
  p.amigos = [j.npc(30, 'M', { vivo: true })];
  p.fil = [j.npc(10, 'M', { vivo: true })];
  assert.equal(j.alvosAssassinato().length, 1, 'filhos e crianças ficam de fora');
  assert.equal(j.bloqueioAssassinato(), '');
});

test('assassinato: pode dar certo ou errado, e as consequências são pesadas', () => {
  let mortes = 0, presos = 0, falhas = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const j = jogo({ age: 30, seed: seed * 977 }), p = j.personagem();
    const alvo = j.npc(35, 'M', { vivo: true, disponivel: true });
    p.amigos = [alvo];
    const r = j.executarAssassinato(alvo, 0.5, false);
    assert.ok(Array.isArray(r));
    if (!alvo.vivo) { mortes++; assert.equal(p.crime.homicidios, 1); }
    else falhas++;
    if (p.prisao.restantes > 0) { presos++; assert.ok(p.prisao.restantes >= 5); }
  }
  assert.ok(mortes > 30 && falhas > 30, `mortes ${mortes}, falhas ${falhas}`);
  assert.ok(presos > 40, 'presos ' + presos);
});

test('assassinato: fluxo de escolha abre a lista de alvos e as opções de ação', () => {
  const j = jogo({ age: 30 }), p = j.personagem();
  const alvo = j.npc(35, 'M', { vivo: true, disponivel: true }); p.amigos = [alvo];
  assert.equal(j.executarCrime('crime:assassinato'), true);
  assert.match(j.Q[0].t, /Cometer um assassinato/);
  assert.equal(j.Q[0].ch.length, 2);
  j.Q[0].ch[0][1]();
  assert.match(j.Q[1].t, /^Assassinato$/);
  assert.equal(j.Q[1].ch.length, 3);
});

test('vida dupla: dá para entrar no crime sem largar o emprego, e o emprego vira cobertura', () => {
  const j = jogo({ age: 40 }), p = j.personagem();
  p.job = { n: 'Médico(a)', sal: 19000, trilha: 'tecnica', nivel: 3, base: 'Médico(a)' };
  j.entrarCrime('fb');
  assert.ok(p.job, 'o emprego continua');
  assert.ok(j.naCrime());
  assert.equal(j.vidaDupla(), true);
  assert.ok(p.crime.historico.some(h => /vida dupla/.test(h.detalhe)));
});

test('vida dupla: colegas desconfiam e dá para sair do emprego ou pagar o silêncio', () => {
  const j = jogo({ age: 40, m: 50000 }), p = j.personagem();
  p.job = { n: 'Médico(a)', sal: 19000, trilha: 'tecnica', nivel: 3, base: 'Médico(a)' };
  j.entrarCrime('fb');
  j.suspeitaNoTrabalho();
  assert.match(j.Q[0].t, /Colegas desconfiam/);
  assert.equal(j.Q[0].ch.length, 3);
  j.Q[0].ch[2][1]();
  assert.equal(p.job, null, 'saiu do emprego para viver só do crime');
  assert.ok(j.naCrime());
});

test('facções reais: nomes, regiões e rivalidades', () => {
  const j = jogo({ age: 25 });
  const nomes = Object.values(j.FACCOES).map(f => f.s);
  for (const s of ['PCC', 'CV', 'TCP', 'ADA', 'FDN', 'GDE', 'BDM']) assert.ok(nomes.includes(s), s);
  assert.equal(j.FACCOES.fb.n, 'Primeiro Comando da Capital');
  assert.equal(j.FACCOES.cdm.n, 'Comando Vermelho');
  assert.equal(j.FACCOES.tcp.n, 'Terceiro Comando Puro');
  assert.ok(j.faccaoPresente('cdm', 'SE', 'Rio de Janeiro') && j.faccaoPresente('tcp', 'SE', 'Rio de Janeiro') && j.faccaoPresente('ada', 'SE', 'Rio de Janeiro'));
  assert.ok(j.faccaoPresente('fb', 'SE', 'São Paulo') && !j.faccaoPresente('tcp', 'SE', 'São Paulo'));
  assert.ok(j.faccaoPresente('bdm', 'NE', 'Bahia') && !j.faccaoPresente('bdm', 'NE', 'Pernambuco'));
  for (let i = 0; i < 40; i++) assert.notEqual(j.rivalDe('cdm'), 'cdm');
});

test('menor de idade no crime: só funções leves, sem violência e com apreensão em vez de prisão', () => {
  const j = jogo({ age: 9 }), p = j.personagem();
  assert.equal(j.cargoMaxIdade(), 0);
  assert.equal(jogo({ age: 13 }).cargoMaxIdade(), 1);
  assert.equal(jogo({ age: 17 }).cargoMaxIdade(), 3);
  assert.equal(jogo({ age: 30 }).cargoMaxIdade(), 7);
  j.entrarCrime('cdm');
  assert.equal(p.crime.cargo, 0);
  for (let i = 0; i < 50; i++) { p.crime.eventos = {}; j.Q.length = 0; if (j.eventoCrime()) { const e = j.Q[0].t; assert.ok(!/Operação policial|Risco de delação|Racha|Guerra|tiro/i.test(e), 'evento violento para criança: ' + e); } }
  j.Q.length = 0;
  j.apreensaoMenor();
  assert.match(j.Q[0].t, /Apreensão/);
  j.Q[0].ch[0][1]();
  assert.equal(p.prisao.restantes, 0, 'sem prisão');
  assert.ok(p.prisao.historico.some(h => /socioeducativa/i.test(h.tipo)));
});

test('a vida do crime tem mais profundidade: dezenas de eventos e ações novas', () => {
  const j = jogo({ age: 30 });
  assert.ok(j.EVENTOS_CRIME.length >= 24, 'eventos ' + j.EVENTOS_CRIME.length);
  for (const id of ['delacao', 'racha', 'testemunha', 'filho-pergunta', 'conselho-tutelar', 'projeto-social']) assert.ok(j.EVENTOS_CRIME.some(e => e.id === id), id);
  const menores = j.EVENTOS_CRIME.filter(e => e.menor).length;
  assert.ok(menores >= 6, 'eventos para menores ' + menores);
});

test('comprar armas: só adultos, posse legal exige 25 anos e ficha limpa, mercado negro a partir dos 18', () => {
  const item = (j, k) => j.PAT().find(x => x.k === k);
  const menor = jogo({ age: 17, m: 50000 });
  assert.equal(item(menor, 'arma:negro').ok, false);
  assert.match(item(menor, 'arma:negro').motivo, /18/);
  assert.match(item(menor, 'arma:legal').motivo, /25/);
  const jovem = jogo({ age: 20, m: 50000 });
  assert.equal(item(jovem, 'arma:legal').ok, false);
  assert.equal(item(jovem, 'arma:negro').ok, true);
  const adulto = jogo({ age: 30, m: 50000 }), p = adulto.personagem();
  assert.equal(item(adulto, 'arma:legal').ok, true);
  p.justica.condenacoes = 1;
  assert.match(item(adulto, 'arma:legal').motivo, /Antecedentes/);
  p.justica.condenacoes = 0;
  const antes = p.caixaCent;
  adulto.executarAcao('arma:legal');
  assert.equal(p.armas.legal, 1);
  assert.equal(adulto.armado(), true);
  assert.ok(p.caixaCent < antes);
  assert.equal(item(adulto, 'arma:legal').ok, false, 'não compra duas');
  assert.ok(item(adulto, 'arma:estande') && item(adulto, 'arma:vender-legal'));
});

test('mercado negro: arma sem registro vira risco de blitz e processo', () => {
  let apreendidas = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const j = jogo({ age: 30, m: 50000, seed: seed * 313 }), p = j.personagem();
    p.armas = { legal: 0, ilegal: 1, treino: 0 };
    j.anoArmas();
    if (j.Q.some(q => /Abordagem/.test(q.t))) apreendidas++;
  }
  assert.ok(apreendidas > 10 && apreendidas < 80, 'abordagens ' + apreendidas + ' de 400');
});

test('quem tem arma tem uma opção a mais no assalto em casa', () => {
  const com = jogo({ age: 30, m: 5000, seed: 77 }), sem = jogo({ age: 30, m: 5000, seed: 77 });
  com.personagem().armas = { legal: 1, ilegal: 0, treino: 0 };
  for (const j of [com, sem]) { for (let i = 0; i < 300 && !j.Q.length; i++) j.eventoAssalto(); }
  assert.ok(com.Q.length && sem.Q.length);
  assert.ok(com.Q[0].ch.some(c => /Reagir com a arma/.test(c[0])));
  assert.ok(!sem.Q[0].ch.some(c => /Reagir com a arma/.test(c[0])));
});
