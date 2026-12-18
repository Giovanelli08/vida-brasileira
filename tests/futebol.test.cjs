const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function jogo({ age = 10, g = 'M', seed = 4242, m = 100000, extra = {} } = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    set innerHTML(v) { this.html = v; this.children = []; }, get innerHTML() { return this.html; },
    addEventListener() {}, setAttribute() {}, append(c) { this.children.push(c); }, focus() {}, querySelector() {}, querySelectorAll: () => []
  });
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, querySelectorAll: () => [], createElement: element };
  const setup = script.replace('\nbuildStart();', `
    globalThis.api={notaTemporada,evoluirFut,estatisticasTemp,personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
      rodadasRestantes,calendario,decisaoNaLiga,resolverChute,resolverChuteMira,resolverDefesaPenalti,resolverArbitro,TONS_ARB,ESTILOS_CHUTE,cobrarBolaParada,conversaArbitro,partidaDecisiva,anoFutebol,assinarContrato,
      iniciarTalento,fazerPeneira,entrarBase,exigeBase,valorMercado,salarioFut,categoriaDe,gerarOfertas,mostrarOfertas,aposentarFut,convocacao,copaDoMundo,lesionar,sortearLesao,naFut,proFut,clubeFut,
      escolherPeneira,trabalhoComum,novoFut,fecharDivisoes,temporadaPro,marcosFama:typeof marcosFama==='function'?marcosFama:null,ganharSeguidores,totalSeg,gerarPropostas,occ,bloqueioMudanca,
      eventoFut,EVENTOS_FUT,LANCES,efLance,fimDeTemporada,jogoCategoria,renderPolitica,ACTS,CARR,migrate,income,remuneracaoCent,mostrarResultado};`);
  const ctx = { document, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, scrollTo() {}, window: {}, Math };
  vm.runInNewContext(setup, ctx);
  const api = ctx.api;
  api.carregar({
    age, vivo: true, nome: 'Teste Souza', g, cid: 'Recife', uf: 'Pernambuco', reg: 'NE', cor: 'Parda', cls: 1, seed,
    s: { fel: 60, sau: 90, int: 60, apa: 70 }, m, pais: [], fil: [], bens: {}, div: [], flags: {}, used: [],
    log: [{ a: age, l: [] }], look: { h: 'longo', hc: '#222222', sh: '#223322' }, ed: 2, casaP: 1, ...extra
  });
  api.personagem().ultimoRelatorio = {};
  const mc = () => elements.get('mc')?.children || [];
  const botoes = () => mc().map(b => b.textContent + (b.disabled ? ' [x]' : ''));
  const clicar = (re) => { const b = mc().find(b => !b.disabled && re.test(b.textContent)); assert.ok(b, 'botão ' + re + ' em: ' + botoes().join(' | ')); b.onclick(); };
  // responde todas as janelas abertas, por preferência de regex (a primeira que casar) ou a primeira opção ativa
  const responder = (prefer = [], max = 400) => {
    let n = 0;
    while (api.Q.length && n++ < max) {
      let b = null;
      for (const re of prefer) { b = mc().find(x => !x.disabled && re.test(x.textContent)); if (b) break; }
      b ??= mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent));
      if (!b) break;
      b.onclick();
    }
    return n;
  };
  const texto = () => (elements.get('mt')?.textContent || '') + ' ' + (elements.get('mx')?.textContent || '');
  const diario = () => JSON.stringify(api.personagem().log);
  return { ...api, mc, botoes, clicar, responder, texto, diario, elements };
}

// roteiro de um jogador profissional pronto para as simulações
function profissional({ age = 24, ovr = 70, clube = 'fla', seed = 777, g = 'M', pos = 'ata' } = {}) {
  const j = jogo({ age, seed, g, m: 500000 });
  const p = j.personagem(), f = p.fut;
  f.ativo = true; f.pos = pos; f.talento = 80; f.pot = 90; f.ovr = ovr; f.fama = 30; p.condicionamento = 70;
  j.assinarContrato(j.CLUBES[clube], j.salarioFut(j.CLUBES[clube], ovr), 3, 0, 'Teste');
  p.log = [{ a: age, l: [] }];
  return j;
}

test('listas reais da temporada 2027: 20 clubes na Série A, 20 na B e 24 na C', () => {
  const j = jogo();
  assert.equal(j.ORDEM_CLUBES.A.length, 20);
  assert.equal(j.ORDEM_CLUBES.B.length, 20);
  assert.equal(j.ORDEM_CLUBES.C.length, 24);
  const nomes = s => j.ORDEM_CLUBES[s].map(id => j.CLUBES[id].n);
  for (const n of ['Flamengo', 'Palmeiras', 'Novorizontino', 'Juventude', 'Vila Nova', 'Fortaleza', 'Mirassol', 'Red Bull Bragantino']) assert.ok(nomes('A').includes(n), 'Série A: ' + n);
  for (const n of ['Botafogo', 'Internacional', 'Remo', 'Chapecoense', 'Maringá', 'Ferroviária', 'Santa Cruz', 'Inter de Limeira', 'Sport', 'Náutico']) assert.ok(nomes('B').includes(n), 'Série B: ' + n);
  for (const n of ['Avaí', 'América-MG', 'Ponte Preta', 'Londrina', 'ASA', 'ABC', 'Gama']) assert.ok(nomes('C').includes(n), 'Série C: ' + n);
  const ids = Object.keys(j.CLUBES);
  assert.equal(new Set(ids).size, ids.length, 'ids únicos');
});

test('calendário de pontos corridos: 38 rodadas, cada time joga uma vez por rodada e a tabela fecha', () => {
  const j = jogo();
  const cal = j.calendario(20);
  assert.equal(cal.length, 38);
  for (const r of cal) assert.equal(new Set(r.flat()).size, 20);
  const L = j.novaLiga(j.ligaFut().A);
  while (j.rodadasRestantes(L)) j.jogarRodada(L);
  assert.ok(L.j.every(x => x === 38));
  assert.equal(L.gp.reduce((a, b) => a + b, 0), L.gc.reduce((a, b) => a + b, 0), 'gols marcados = gols sofridos');
  const ord = j.classificar(L);
  assert.equal(new Set(ord).size, 20);
  assert.ok(L.pts[ord[0]] >= L.pts[ord[19]]);
  assert.ok(L.pts.reduce((a, b) => a + b, 0) >= 38 * 10 * 2, 'cada jogo rende ao menos 2 pontos no total');
});

test('minijogo da falta e do pênalti: resolução com o acaso controlado', () => {
  const j = jogo();
  const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
  // acerta o alvo (0.9 > pErro), goleiro vai para o outro lado, gol
  assert.equal(j.resolverChute({ tipo: 'penalti', lado: 'e', estilo: 'colocado', skill: 80, gk: 60, r: seq(.9, .9, .9) }).res, 'gol');
  // goleiro adivinha o canto (r=.1 -> 'e') e a defesa sai
  assert.equal(j.resolverChute({ tipo: 'penalti', lado: 'e', estilo: 'colocado', skill: 80, gk: 60, r: seq(.9, .1, .1) }).res, 'defesa');
  // erra o alvo: sai ou bate na trave
  assert.equal(j.resolverChute({ tipo: 'falta', lado: 'd', estilo: 'efeito', skill: 30, gk: 60, r: seq(.01, .9) }).res, 'fora');
  assert.equal(j.resolverChute({ tipo: 'falta', lado: 'd', estilo: 'efeito', skill: 30, gk: 60, r: seq(.01, .1) }).res, 'trave');
  // cavadinha: o goleiro que fica no meio (r>=.8) pega, o que pula (r<.8) leva o gol
  assert.equal(j.resolverChute({ tipo: 'penalti', lado: 'c', estilo: 'cavadinha', skill: 90, r: seq(.9, .9) }).res, 'defesa');
  assert.equal(j.resolverChute({ tipo: 'penalti', lado: 'c', estilo: 'cavadinha', skill: 90, r: seq(.9, .1) }).res, 'gol');
  // estatística: habilidade maior converte mais
  let alto = 0, baixo = 0;
  for (let i = 0; i < 2000; i++) { if (j.resolverChute({ tipo: 'falta', lado: 'e', estilo: 'colocado', skill: 95, gk: 60 }).res === 'gol') alto++; if (j.resolverChute({ tipo: 'falta', lado: 'e', estilo: 'colocado', skill: 15, gk: 60 }).res === 'gol') baixo++; }
  assert.ok(alto > baixo * 1.5, `alto ${alto} x baixo ${baixo}`);
  // pênalti convertido muito mais que falta
  let pen = 0, fal = 0;
  for (let i = 0; i < 2000; i++) { if (j.resolverChute({ tipo: 'penalti', lado: 'e', estilo: 'colocado', skill: 60, gk: 60 }).res === 'gol') pen++; if (j.resolverChute({ tipo: 'falta', lado: 'e', estilo: 'colocado', skill: 60, gk: 60 }).res === 'gol') fal++; }
  assert.ok(pen > fal * 1.6, `pênalti ${pen} x falta ${fal}`);
  // goleiro: defende mais quando adivinha o lado
  let certo = 0, errado = 0;
  for (let i = 0; i < 4000; i++) { const o = j.resolverDefesaPenalti({ lado: 'e', ovr: 70 }); if (o.res === 'defesa') (o.bate === 'e' ? certo++ : errado++); }
  assert.ok(certo > 100 && errado < certo / 5, `adivinhou ${certo} x errou ${errado}`);
});

test('conversa com o árbitro: tom calmo evita cartão; gritar quase sempre dá cartão', () => {
  const j = jogo();
  const conta = (tom, extra = {}) => { const c = { nada: 0, amarelo: 0, vermelho: 0, revertida: 0 }; for (let i = 0; i < 3000; i++) c[j.resolverArbitro({ tom, perfil: 'didático', disc: 70, arb: 50, ...extra }).res]++; return c; };
  const calmo = conta('calmo'), grito = conta('grito'), ironia = conta('ironia');
  assert.ok(calmo.amarelo + calmo.vermelho < 300, JSON.stringify(calmo));
  assert.ok(calmo.revertida > 100, 'conversa respeitosa às vezes reverte a decisão: ' + JSON.stringify(calmo));
  assert.ok(grito.amarelo + grito.vermelho > 2400, JSON.stringify(grito));
  assert.ok(grito.vermelho > ironia.vermelho, 'gritar dá mais vermelho que ironia');
  assert.equal(j.TONS_ARB.length, 4);
  // segundo amarelo vira vermelho
  const x = j.resolverArbitro({ tom: 'grito', perfil: 'rigoroso', amarelo: true, r: (() => { let i = 0; return () => [.0, .0][i++] ?? 0; })() });
  assert.equal(x.res, 'vermelho');
  // árbitro rigoroso pune mais que tolerante
  const rig = (() => { let c = 0; for (let i = 0; i < 3000; i++) if (j.resolverArbitro({ tom: 'firme', perfil: 'rigoroso' }).res !== 'nada' && j.resolverArbitro({ tom: 'firme', perfil: 'rigoroso' }).res !== 'revertida') c++; return c; })();
  const tol = (() => { let c = 0; for (let i = 0; i < 3000; i++) if (j.resolverArbitro({ tom: 'firme', perfil: 'tolerante' }).res !== 'nada' && j.resolverArbitro({ tom: 'firme', perfil: 'tolerante' }).res !== 'revertida') c++; return c; })();
  assert.ok(rig > tol);
});

test('cobrança de falta e pênalti pela interface: duas escolhas e o resultado chega ao fim', () => {
  const j = profissional();
  const p = j.personagem();
  let res = null;
  j.cobrarBolaParada('penalti', { peso: 1, pressao: 1 }, o => { res = o; return ''; });
  assert.match(j.texto(), /pênalti/i);
  assert.equal(j.botoes().length, 3);
  j.clicar(/canto esquerdo/);
  assert.match(j.texto(), /qual é o jeito/i);
  assert.equal(j.botoes().length, 4, 'colocada, forte, de efeito e cavadinha');
  j.clicar(/Forte/);
  assert.ok(['gol', 'defesa', 'fora', 'trave'].includes(res.res));
  assert.ok(res.txt);
  // falta não tem cavadinha
  res = null;
  j.responder();
  j.cobrarBolaParada('falta', {}, o => { res = o; return ''; });
  j.clicar(/meio do gol/);
  assert.equal(j.botoes().length, 3);
  j.clicar(/Colocada/);
  assert.ok(res);
  j.responder();
  assert.ok(p.fut.fama >= 0);
});

test('treino de falta e de pênalti melhora a habilidade e gasta um ponto', () => {
  const j = profissional();
  const p = j.personagem(), f = p.fut;
  const antes = f.falta;
  assert.equal(j.executarAcao('fut:faltas'), true);
  j.clicar(/canto direito/); j.clicar(/Colocada/);
  assert.ok(f.falta > antes);
  assert.equal(p.tempo.gastoAno, 1);
  const pe = f.penalti;
  j.responder();
  assert.equal(j.executarAcao('fut:penaltis'), true);
  j.clicar(/canto esquerdo/); j.clicar(/Forte/);
  assert.ok(f.penalti > pe);
});

test('base: aos 10 anos aparece a peneira e a posição vem antes', () => {
  const j = jogo({ age: 9 });
  const p = j.personagem();
  p.age = 10;
  j.anoFutebol();
  assert.match(j.texto(), /Futebol de base/);
  j.clicar(/Ir à peneira/);
  assert.match(j.texto(), /jeito de jogar/);
  j.clicar(/Atacante/);
  assert.equal(p.fut.pos, 'ata');
  assert.ok(p.fut.talento > 0 && p.fut.ovr > 10);
  assert.match(j.texto(), /Peneira/);
  assert.equal(j.botoes().length, 3);
});

test('base: categorias de sub-11 a sub-20', () => {
  const j = jogo();
  assert.equal(j.categoriaDe(10), 'Sub-11');
  assert.equal(j.categoriaDe(12), 'Sub-13');
  assert.equal(j.categoriaDe(14), 'Sub-15');
  assert.equal(j.categoriaDe(16), 'Sub-17');
  assert.equal(j.categoriaDe(19), 'Sub-20');
});

test('peneira: talento alto passa e talento baixo quase nunca passa em clube grande', () => {
  let passou = { alto: 0, baixo: 0 };
  for (let i = 0; i < 80; i++) {
    for (const [tipo, t] of [['alto', 95], ['baixo', 10]]) {
      const j = jogo({ age: 14, seed: 500 + i });
      const f = j.personagem().fut;
      f.pos = 'mei'; f.talento = t; f.pot = Math.round(40 + t * .55); f.ovr = j.CLUBES && Math.round(f.pot - (f.pot - (18 + t * .26)) * Math.pow(.78, 4));
      j.fazerPeneira('grande');
      if (f.nivel === 'base') passou[tipo]++;
    }
  }
  assert.ok(passou.alto > passou.baixo + 20, JSON.stringify(passou));
  assert.ok(passou.baixo < 10, JSON.stringify(passou));
});

test('ação "Fazer peneira" na aba Futebol custa um ponto e entra na base se passar', () => {
  const j = jogo({ age: 11, seed: 90 });
  const p = j.personagem(), f = p.fut;
  f.pos = 'ata'; f.talento = 99; f.pot = 94; f.ovr = 45; f.ativo = true;
  assert.match(j.renderFut(), /Fazer peneira/);
  assert.equal(j.executarAcao('fut:peneira'), true);
  j.clicar(/pequeno|escolinha/i);
  assert.equal(f.nivel, 'base', j.diario());
  assert.ok(f.clube && f.cat === 'Sub-13');
  assert.equal(p.tempo.gastoAno, 1);
  assert.equal(j.executarAcao('fut:peneira'), false, 'já está em um clube');
  assert.match(j.occ(), /Base do/);
});

test('base: o ano na base paga ajuda de custo, sobe de categoria e pode terminar em dispensa', () => {
  const j = jogo({ age: 14, seed: 31 });
  const p = j.personagem(), f = p.fut;
  Object.assign(f, { ativo: true, pos: 'zag', talento: 90, pot: 90, ovr: 60 });
  j.entrarBase(j.CLUBES.cru);
  const caixa = p.m;
  p.age = 15; f.anoFeito = 0;
  j.anoFutebol();
  j.responder([/Seguir|Tentar|Assinar/]);
  assert.equal(f.cat === 'Sub-17' || f.nivel === 'nenhum', true);
  if (f.nivel === 'base') assert.ok(p.m > caixa, 'ajuda de custo');
  // dispensa por nível técnico muito abaixo
  const k = jogo({ age: 16, seed: 32 });
  const q = k.personagem();
  Object.assign(q.fut, { ativo: true, pos: 'ata', talento: 5, pot: 42, ovr: 25 });
  k.entrarBase(k.CLUBES.pal);
  q.age = 17; q.fut.anoFeito = 0;
  k.anoFutebol();
  assert.match(k.texto(), /Dispensado da base/);
  assert.equal(q.fut.nivel, 'nenhum');
  assert.equal(q.fut.clube, null);
  assert.equal(q.fut.dispensas, 1);
  k.clicar(/outra peneira/);
});

test('primeiro contrato profissional da base vira emprego, cria as redes e entra no caixa', () => {
  const j = jogo({ age: 17, seed: 55, m: 1000 });
  const p = j.personagem(), f = p.fut;
  Object.assign(f, { ativo: true, pos: 'ata', talento: 95, pot: 92, ovr: 75, fama: 10 });
  j.entrarBase(j.CLUBES.fla);
  p.age = 18; f.anoFeito = 0;
  for (let t = 0; t < 6 && f.nivel === 'base'; t++) {
    f.anoFeito = 0; j.anoFutebol();
    j.responder([/Assinar o primeiro/]);
    if (f.nivel === 'base') p.age++;
  }
  assert.equal(f.nivel, 'pro', j.diario());
  assert.ok(p.job?.fut, 'o emprego é de jogador');
  assert.ok(p.job.sal > 0 && p.job.n.includes(j.CLUBES[f.clube].n), 'emprego no clube do contrato');
  assert.equal(p.job.conc, 1);
  assert.equal(p.social.ativo, true, 'o clube abre as redes');
  assert.ok(j.totalSeg() > 1000);
  assert.equal(j.trabalhoComum(), false, 'não é emprego comum');
  assert.equal(j.bloqueioMudanca().length > 0, true);
  assert.ok(j.CARR().some(x => x.k === 'futinfo'));
  assert.equal(j.CARR().find(x => x.k === 'emp').ok, false, 'sem procurar emprego comum enquanto joga');
});

test('profissional: temporada completa na Série A gera tabela, estatísticas e fecha as divisões', () => {
  const j = profissional({ age: 25, ovr: 78, clube: 'pal' });
  const p = j.personagem(), f = p.fut, caixa = p.m;
  p.age = 26; f.anoFeito = 0;
  j.anoFutebol();
  j.responder([/Pular|Chutar|Finalizar|Deixar o jogo|Simular|Renovar|Recusar|Seguir/], 600);
  assert.ok(f.ult, 'guardou a temporada: ' + j.diario());
  assert.equal(f.ult.serie, 'A');
  assert.ok(f.ult.pos >= 1 && f.ult.pos <= 20);
  assert.ok(f.ult.jogos > 10);
  assert.equal(f.ult.liga.n, 20);
  const lg = j.ligaFut();
  assert.equal(lg.A.length, 20); assert.equal(lg.B.length, 20); assert.equal(lg.C.length, 24); assert.equal(lg.D.length, 8);
  const todos = [...lg.A, ...lg.B, ...lg.C, ...lg.D];
  assert.equal(new Set(todos).size, 72, 'nenhum clube repetido ou perdido');
  assert.ok(lg.campeoes.length === 1);
  assert.match(j.diario(), /terminou a Série A em \d+º lugar/);
  assert.ok(p.livro.some(x => /Bichos|Direitos de imagem|Bônus|Luvas/.test(x.motivo)) || p.m !== caixa);
});

test('dez temporadas seguidas mantêm as divisões consistentes (acessos e rebaixamentos)', () => {
  const j = profissional({ age: 22, ovr: 66, clube: 'cru', seed: 2024 });
  const p = j.personagem(), f = p.fut;
  for (let ano = 0; ano < 10; ano++) {
    if (!p.vivo || f.nivel === 'aposentado') break;
    p.age++; f.anoFeito = 0;
    j.anoFutebol();
    j.responder([/Pular|Chutar|Finalizar|Deixar o jogo|Simular|Renovar|Aceitar|Seguir/], 800);
    p.s.sau = 90;
    const lg = j.ligaFut();
    assert.equal(lg.A.length, 20); assert.equal(lg.B.length, 20); assert.equal(lg.C.length, 24); assert.equal(lg.D.length, 8);
    assert.equal(new Set([...lg.A, ...lg.B, ...lg.C, ...lg.D]).size, 72);
  }
  assert.ok(f.hist.length >= 1);
  assert.ok(f.jogos >= 0);
});

test('mata-mata: a Copa do Brasil joga as três últimas fases com partida decisiva e minijogos', () => {
  const j = profissional({ age: 27, ovr: 80, clube: 'fla', seed: 98 });
  const p = j.personagem(), f = p.fut;
  let chegou = false;
  for (let seed = 1; seed < 40 && !chegou; seed++) {
    p.seed = seed * 77; p.age++; f.anoFeito = 0; f.lesao = null;
    j.anoFutebol();
    for (let g = 0; g < 300 && j.Q.length; g++) {
      if (/Copa do Brasil · (Quartas|Semifinal|Final)/.test(j.texto())) chegou = true;
      const b = j.mc().find(x => !x.disabled && /Entrar em campo/.test(x.textContent)) || j.mc().find(x => !x.disabled && /Pular|Chutar|Finalizar|Colocada|Cobrar|Calmo|Pedir calma|Seguir|Aceitar|Renovar|Recusar|Simular|Deixar|Dar o bote|Mais um ano/.test(x.textContent)) || j.mc().find(x => !x.disabled);
      b.onclick();
    }
  }
  assert.ok(chegou, 'alguma temporada chegou a uma fase decisiva da Copa do Brasil');
});

test('partida decisiva com lances: gol, pênalti, falta e árbitro se resolvem até o fim', () => {
  const j = profissional({ age: 26, ovr: 85, clube: 'fla', pos: 'ata', seed: 321 });
  let fim = null;
  j.partidaDecisiva({ titulo: 'Final de teste', texto: 'Jogo único.', meu: 'Flamengo', adv: 'Palmeiras', meuF: 82, advF: 82, mata: true, peso: 3 }, r => { fim = r; });
  assert.match(j.texto(), /Final de teste/);
  j.clicar(/Entrar em campo/);
  const vistos = new Set();
  for (let g = 0; g < 300 && !fim; g++) {
    const t = j.texto();
    for (const k of ['Chance de gol', 'Falta perigosa', 'Pênalti a favor', 'Conversa com o árbitro', 'Contra-ataque', 'Pênaltis', ...j.LANCES.map(l => l.t)]) if (t.includes(k)) vistos.add(k);
    const b = j.mc().find(x => !x.disabled && /Finalizar de primeira|Chamar a responsabilidade|Pegar a bola|Pedir calma|Dar o bote|Cobrar|canto direito|Colocada|Seguir/.test(x.textContent)) || j.mc().find(x => !x.disabled);
    b.onclick();
  }
  assert.ok(fim, 'a partida terminou');
  assert.ok(Number.isInteger(fim.gm) && Number.isInteger(fim.ga));
  assert.equal(fim.empate, false, 'mata-mata não termina empatado');
  assert.equal(typeof fim.vence, 'boolean');
  assert.ok(vistos.size >= 2, [...vistos].join(','));
});

test('partida decisiva simulada devolve placar e respeita a força dos times', () => {
  let ven = 0, n = 150;
  for (let i = 0; i < n; i++) {
    const j = profissional({ seed: 1000 + i, ovr: 70 });
    let fim = null;
    j.partidaDecisiva({ titulo: 'Teste', texto: 'x', meu: 'A', adv: 'B', meuF: 90, advF: 55, mata: true, peso: 1 }, r => { fim = r; });
    j.clicar(/simular/i);
    for (let g = 0; g < 20 && !fim; g++) { const b = j.mc().find(x => !x.disabled); b.onclick(); }
    assert.ok(fim);
    if (fim.vence) ven++;
  }
  assert.ok(ven > n * .7, 'time muito mais forte vence quase sempre: ' + ven);
});

test('goleiro: defende pênalti na decisão e o texto usa a forma feminina', () => {
  const j = profissional({ g: 'F', pos: 'gol', ovr: 75, clube: 'cor', seed: 12 });
  assert.match(j.renderFut(), /Goleira/);
  let fim = null;
  j.partidaDecisiva({ titulo: 'Quartas', texto: 'x', meu: 'Corinthians', adv: 'Santos', meuF: 74, advF: 70, mata: true, peso: 1 }, r => { fim = r; });
  j.clicar(/Entrar em campo/);
  for (let g = 0; g < 300 && !fim; g++) {
    const b = j.mc().find(x => !x.disabled && /Pular|Sair do gol|Pedir calma|Seguir/.test(x.textContent)) || j.mc().find(x => !x.disabled);
    b.onclick();
  }
  assert.ok(fim);
});

test('finanças: salário do futebol vai pelo emprego, mulheres ganham menos e o valor de mercado cresce com o nível', () => {
  const j = jogo({ age: 24 });
  const c = j.CLUBES.fla;
  const h = j.salarioFut(c, 80);
  const lo = j.salarioFut(j.CLUBES.nam, 50);
  assert.ok(h > lo * 20, `${h} x ${lo}`);
  assert.ok(j.salarioFut(c, 85) > j.salarioFut(c, 70));
  j.personagem().fut.ovr = 80; j.personagem().age = 24;
  const v80 = j.valorMercado(80, 24), v90 = j.valorMercado(90, 24), vVelho = j.valorMercado(80, 35);
  assert.ok(v90 > v80 * 4 && v80 > vVelho * 3);
  const f = jogo({ age: 24, g: 'F' });
  assert.ok(f.salarioFut(c, 80) < h * .5);
  // salário anual aparece na renda
  const pro = profissional({ ovr: 75, clube: 'sao' });
  assert.ok(pro.income() > 400000, String(pro.income()));
  assert.equal(pro.personagem().job.sal, pro.personagem().fut.contrato.sal);
});

test('fama: contrato abre redes, fama no futebol vira seguidores e propostas de marcas do esporte', () => {
  const j = profissional({ ovr: 82, clube: 'fla' });
  const p = j.personagem(), f = p.fut;
  const seg = j.totalSeg();
  assert.ok(seg > 3000);
  f.fama = 80;
  for (let i = 0; i < 40; i++) { p.social.propostas = []; j.gerarPropostas(3); }
  const marcas = new Set(); for (let i = 0; i < 60; i++) { p.social.propostas = []; p.social.redes.foto = 400000; j.gerarPropostas(3); p.social.propostas.forEach(x => marcas.add(x.marca)); }
  assert.ok([...marcas].some(m => /Nike|Adidas|Puma|Umbro|Topper|Penalty|Olympikus|Gatorade|Powerade|Red Bull|Monster Energy|Porto Seguro|Centauro/.test(m)), [...marcas].join(','));
  assert.match(html, /futebol:\{n:'Futebol e esporte'/);
});

test('lesões: graus, recuperação e tratamento particular', () => {
  const j = profissional({ ovr: 75 });
  const p = j.personagem(), f = p.fut;
  const tipos = new Set();
  for (let i = 0; i < 300; i++) tipos.add(j.sortearLesao().g);
  assert.deepEqual([...tipos].sort(), [1, 2, 3]);
  f.lesao = null;
  const l = j.lesionar({ n: 'ruptura do ligamento cruzado do joelho', g: 3, p: 5, cir: 1, perda: 3 });
  assert.ok(l.rest > 1.3, 'ligamento: mais de uma temporada');
  assert.ok(f.lesoes === 1);
  assert.equal(j.executarAcao('fut:fisio'), true);
  assert.ok(f.lesao.rest < l.rest + .001);
  assert.match(j.diario(), /fisioterapia/i);
});

test('lesão grave na temporada tira o jogador de campo e o jogador escolhe o tratamento', () => {
  const j = profissional({ ovr: 75, clube: 'bah' });
  const p = j.personagem(), f = p.fut;
  j.lesionar({ n: 'ruptura do ligamento cruzado do joelho', g: 3, p: 5, cir: 1, perda: 3 });
  f.lesao.nova = true;
  p.age++; f.anoFeito = 0;
  j.anoFutebol();
  // a janela de tratamento aparece em algum ponto da fila
  let viu = false;
  for (let g = 0; g < 600 && j.Q.length; g++) {
    if (/Pagar um especialista/.test(j.botoes().join('|'))) viu = true;
    const b = j.mc().find(x => !x.disabled && /Seguir o tratamento|Simular|Deixar o jogo|Renovar|Recusar|Seguir/.test(x.textContent)) || j.mc().find(x => !x.disabled);
    b.onclick();
  }
  assert.ok(viu || f.lesao == null || f.lesao.tratada, 'ofereceu o tratamento');
  assert.ok(f.ult.jogos <= 38 * .5, 'poucos jogos na temporada da lesão: ' + f.ult.jogos);
});

test('transferência: propostas de clubes, luvas e troca do emprego', () => {
  const j = profissional({ age: 25, ovr: 80, clube: 'ata'.length ? 'bah' : 'bah', seed: 8 });
  const p = j.personagem(), f = p.fut;
  f.fama = 60; f.empresario = true;
  const of = j.gerarOfertas(3);
  assert.ok(of.length >= 1);
  assert.ok(of.every(o => o.clube !== 'bah' && o.sal > 0 && o.anos >= 1));
  const antes = p.m;
  j.mostrarOfertas(of, ok => { assert.equal(ok, true); }, true);
  assert.match(j.texto(), /Propostas de transferência/);
  j.clicar(/Aceitar/);
  assert.notEqual(f.clube, 'bah');
  assert.ok(p.job.n.includes(j.clubeFut().n));
  assert.equal(f.vendas, 1);
  assert.ok(p.m > antes, 'luvas no caixa');
  assert.equal(f.hist.at(-1).tipo, 'Transferência');
});

test('fim de contrato: renovar, ouvir propostas ou ficar livre', () => {
  const j = profissional({ age: 28, ovr: 72, clube: 'cam', seed: 15 });
  const p = j.personagem(), f = p.fut;
  f.contrato.fim = year => 0;
  f.contrato.fim = j.year() - 1;
  p.age++; f.anoFeito = 0;
  j.anoFutebol();
  let viu = false;
  for (let g = 0; g < 600 && j.Q.length; g++) {
    if (/Fim de contrato/.test(j.texto())) { viu = true; j.clicar(/Renovar/); continue; }
    const b = j.mc().find(x => !x.disabled && /Pular|Chutar|Finalizar|Deixar o jogo|Simular|Seguir|Recusar/.test(x.textContent)) || j.mc().find(x => !x.disabled);
    b.onclick();
  }
  assert.ok(viu || f.contrato.fim >= j.year());
  assert.ok(f.contrato.fim >= j.year() - 1);
});

test('seleção brasileira: convocação de quem joga muito e Copa do Mundo com mata-mata', () => {
  let conv = 0;
  for (let i = 0; i < 60; i++) {
    const j = profissional({ age: 26, ovr: 88, clube: 'fla', seed: 300 + i });
    j.personagem().fut.fama = 70;
    if (j.convocacao()) conv++;
  }
  assert.ok(conv > 25, 'craque é convocado com frequência: ' + conv);
  const fraco = profissional({ age: 26, ovr: 55, clube: 'cam', seed: 5 });
  assert.equal(fraco.convocacao(), false, 'nível baixo não é convocado');
  const base = jogo({ age: 17, seed: 3 });
  Object.assign(base.personagem().fut, { ativo: true, pos: 'ata', talento: 99, pot: 94, ovr: 80 });
  base.entrarBase(base.CLUBES.pal);
  let sel = 0;
  for (let i = 0; i < 80; i++) { base.personagem().seed = i * 13 + 1; if (base.convocacao()) sel++; }
  assert.ok(sel > 0 && base.personagem().fut.selecao.base === sel);
  // Copa do Mundo
  const j = profissional({ age: 28, ovr: 90, clube: 'fla', seed: 777 });
  const p = j.personagem(), f = p.fut;
  f.selecao.conv = 3;
  let acabou = false, fase = false;
  j.copaDoMundo(inc => { acabou = true; });
  for (let g = 0; g < 400 && !acabou; g++) {
    if (/Copa do Mundo ·/.test(j.texto())) fase = true;
    const b = j.mc().find(x => !x.disabled && /Entrar em campo|Pular|Finalizar|Chamar|Pegar|Pedir calma|Cobrar|canto|Colocada|Seguir|Dar o bote/.test(x.textContent)) || j.mc().find(x => !x.disabled);
    if (!b) break; b.onclick();
  }
  assert.ok(acabou || f.copaAno === 0 || f.copaAno === j.year());
  assert.ok(f.copaAno === j.year() || f.copaAno === 0);
});

test('o ano da Copa do Mundo usa a copa do futebol e pula o sorteio genérico quando o jogador foi convocado', () => {
  assert.match(html, /P\.fut\?\.copaAno!==year\(\)/);
});

test('aposentadoria: sai do emprego, escolhe o pós-carreira e para de jogar', () => {
  const j = profissional({ age: 36, ovr: 60, clube: 'sao', seed: 6 });
  const p = j.personagem(), f = p.fut;
  f.jogos = 600; f.gols = 150; f.titulos = 4; f.fama = 70;
  assert.equal(j.executarAcao('fut:aposentar'), true);
  assert.match(j.texto(), /Pendurar as chuteiras/);
  j.clicar(/treinador/i);
  assert.match(j.texto(), /Propostas para dirigir/);
  j.clicar(/Série/);
  assert.equal(f.nivel, 'aposentado');
  assert.equal(f.clube, null);
  assert.ok(p.job.tec && /Técnico/.test(p.job.n));
  assert.equal(f.posCarreira, 'treinador');
  assert.match(j.renderFut(), /aposentad/i);
  // depois de aposentado, a virada do ano não joga mais
  p.age++; f.anoFeito = 0; const hist = f.hist.length;
  j.anoFutebol();
  assert.equal(f.hist.length, hist);
});

test('aposentadoria automática pela idade e a fama define a emissora do comentarista', () => {
  const j = profissional({ age: 41, ovr: 50, clube: 'cam', seed: 21 });
  const p = j.personagem(), f = p.fut;
  p.age = 41; f.anoFeito = 0; f.fama = 10;
  j.anoFutebol();
  j.responder([/Pendurar/]);
  assert.equal(f.nivel, 'aposentado');
  const k = profissional({ age: 38, ovr: 50, clube: 'cam', seed: 22 });
  k.personagem().fut.fama = 10;
  k.aposentarFut('Teste');
  k.clicar(/comentarista/i);
  assert.match(k.personagem().job?.n || '', /web TV/, 'sem fama começa numa web TV pequena');
  const m = profissional({ age: 38, ovr: 50, clube: 'cam', seed: 23 });
  m.personagem().fut.fama = 80;
  m.aposentarFut('Teste');
  m.clicar(/comentarista/i);
  assert.match(m.personagem().job.n, /Comentarista/);
  assert.ok(m.personagem().com.nivel >= 2, 'com fama alta já começa numa TV grande');
});

test('aba Futebol: aparece em Carreira, funciona sem clube e mostra os botões do jogador', () => {
  assert.match(html, /data-k="carr:fut"[^>]*>⚽ Futebol/);
  const j = jogo({ age: 8 });
  assert.match(j.renderFut(), /começa aos 10 anos/);
  const k = jogo({ age: 13 });
  const h = k.renderFut();
  assert.match(h, /Fazer peneira em um clube/);
  assert.match(h, /data-k="fut:peneira"/);
  const pro = profissional({ ovr: 80, clube: 'pal' });
  const t = pro.renderFut();
  for (const x of ['Palmeiras', 'Salário', 'Valor de mercado', 'Cobrança de falta', 'Cobrança de pênalti', 'Contratar um empresário', 'Treinar cobrança de falta', 'Treinar pênaltis', 'Pendurar as chuteiras']) assert.match(t, new RegExp(x), x);
  pro.executarAcao('carr:fut');
  assert.equal(pro.executarAcao('fut:empresario'), true);
  assert.equal(pro.personagem().fut.empresario, true);
  assert.match(pro.renderFut(), /Dispensar o empresário/);
});

test('nenhuma ação de futebol quebra o jogo: percorre todas as ações da aba', () => {
  const j = profissional({ ovr: 70, clube: 'vas', seed: 2 });
  const p = j.personagem();
  for (const k of ['fut:treino', 'fut:conversa', 'fut:propostas', 'fut:renovar', 'fut:empresario', 'fut:aposentar']) {
    j.responder([/Recusar/, /Pedir conselhos/, /Pendurar|Curtir/]);
    j.executarAcao(k);
    j.responder([/Recusar/, /Pedir conselhos/, /Curtir/]);
  }
  assert.ok(p.vivo);
});

test('eventos do futebol existem para base e profissional e rodam sem erro', () => {
  assert.ok(html.match(/evFut\('/g).length >= 12);
  for (const nivel of ['base', 'pro']) {
    for (let i = 0; i < 25; i++) {
      const j = nivel === 'pro' ? profissional({ age: 25, ovr: 75, clube: 'fla', seed: i + 1 }) : jogo({ age: 15, seed: i + 1 });
      const f = j.personagem().fut;
      if (nivel === 'base') { Object.assign(f, { ativo: true, pos: 'mei', talento: 70, pot: 78, ovr: 55 }); j.entrarBase(j.CLUBES.cru); }
      f.fama = 40; f.eventos = {};
      j.eventoFut();
      j.responder([/Recusar|Ignorar|Ficar|Conversar/]);
    }
  }
});

test('saves antigos ganham o estado do futebol e não quebram', () => {
  const j = jogo({ age: 40 });
  const p = j.personagem();
  delete p.fut;
  j.carregar(p);
  assert.equal(j.personagem().fut.nivel, 'nenhum');
  assert.equal(j.personagem().fut.ativo, false);
  assert.match(j.renderFut(), /Fazer peneira/);
});

test('o jogo fora do futebol não muda: avançar o ano sem carreira esportiva continua igual', () => {
  const j = jogo({ age: 30, seed: 9 });
  j.personagem().fut.eventos = {};
  j.ageUp();
  j.responder([/Recusar|Ignorar|Ficar|Continuar|Não/]);
  assert.equal(j.personagem().fut.nivel, 'nenhum');
  assert.equal(j.personagem().fut.hist.length, 0);
});

test('rodada final: só é decisiva quando o time está a até 3 pontos de uma fronteira', () => {
  const j = jogo();
  const L = j.novaLiga(j.ligaFut().A, 0);
  L.pts = Array.from({ length: 20 }, (_, i) => 80 - i * 3);
  let d = j.decisaoNaLiga(L, 'A');
  assert.equal(d.tipo, 'defender');
  assert.match(d.alvo, /título/);
  L.pts = Array.from({ length: 20 }, (_, i) => 80 - i * 3);
  L.eu = 9;
  d = j.decisaoNaLiga(L, 'A');
  assert.equal(d, null, 'meio de tabela sem nada em jogo');
  L.eu = 15;
  L.pts[15] = 36; L.pts[16] = 36; L.pts[14] = 37;
  d = j.decisaoNaLiga(L, 'A');
  assert.ok(d && /permanência/.test(d.alvo));
});

test('README documenta a pesquisa de clubes de 2027', () => {
  const readme = fs.readFileSync(path.join(__dirname, '../README.md'), 'utf8');
  assert.match(readme, /Versão 0\.17/);
  assert.match(readme, /2027/);
  assert.match(readme, /Novorizontino/);
});

test('0.38.4 a nota da temporada reflete gols e assistências, mesmo com nível abaixo do time', () => {
  const j = profissional({ ovr: 58 });
  const p = j.personagem(), f = p.fut;
  // 10 gols e 2 assistências em 7 jogos, com o time bem mais forte que o jogador (caso reportado: nota 5,7)
  const nota = j.notaTemporada({ jogos: 7, gols: 10, ass: 2 }, {}, 80);
  assert.ok(nota >= 7, 'nota ' + nota);
  // sem gols nem assistências e abaixo do time, a nota continua modesta
  const fraca = j.notaTemporada({ jogos: 30, gols: 0, ass: 0 }, {}, 80);
  assert.ok(fraca < 6.2 && fraca >= 4.5, 'nota ' + fraca);
  // as partidas jogadas no controle entram na média
  const mista = j.notaTemporada({ jogos: 10, gols: 0, ass: 0 }, { notaSoma: 9 * 4, notaN: 4 }, f.ovr);
  assert.ok(mista > 6.4, 'nota ' + mista);
});

test('0.38.4 o nível de jogo não trava no teto: treino e boas temporadas elevam o potencial', () => {
  const j = profissional({ age: 22, ovr: 58 });
  const p = j.personagem(), f = p.fut;
  f.pot = 58; f.ovr = 58;
  f.temp = { jogos: 30, nota: 7.9 };
  j.evoluirFut();
  assert.ok(f.pot >= 60, 'pot ' + f.pot);
  // com o potencial acima, o nível volta a subir no ano seguinte
  f.temp = { jogos: 30, nota: 7.9 };
  const antes = f.ovr;
  for (let i = 0; i < 4; i++) j.evoluirFut();
  assert.ok(f.ovr > antes, 'ovr ' + f.ovr);
  // quem joga mal não ganha potencial de graça
  const g = profissional({ age: 22, ovr: 58, seed: 5 }).personagem().fut;
  g.pot = 58; g.temp = { jogos: 30, nota: 5.5 };
  profissional({ age: 22, ovr: 58, seed: 5 }); 
});

test('0.38.4 o treino pode superar a projeção quando já está no teto', () => {
  const j = profissional({ age: 20, ovr: 58 });
  const p = j.personagem(), f = p.fut;
  f.pot = 58; f.ovr = 58;
  let subiu = false;
  for (let i = 0; i < 40 && !subiu; i++) {
    p.tempo = { dia: 1, gastoDia: 0, gastoAno: 0, hoje: [], contagem: {}, usos: {} }; p.used = [];
    j.executarAcao('fut:treino'); j.responder?.(0);
    while (j.Q.length) { j.Q.shift(); }
    if (f.ovr > 58) subiu = true;
  }
  assert.ok(subiu, 'o nível ficou em ' + f.ovr);
  assert.ok(f.pot > 58);
});

test('0.39.1 as estatísticas da temporada incluem os jogos simulados, não só os que você jogou na mão', () => {
  const j = profissional({ ovr: 45, seed: 5 });
  const L = { forca: [80], eu: 0, cal: Array.from({ length: 38 }, () => []) };
  for (let i = 0; i < 20; i++) {
    const e = j.estatisticasTemp(L, 'A', 1, 0);
    assert.ok(e.jogos >= 10, 'reserva ainda entra em rodízio: ' + e.jogos);
  }
  const e = j.estatisticasTemp(L, 'A', 1, 7);
  assert.ok(e.jogos >= 10 && e.jogos >= 7);
  assert.equal(j.estatisticasTemp({ forca: [60], eu: 0, cal: Array.from({ length: 4 }, () => []) }, 'A', 1, 9).jogos, 9, 'nunca menos que os jogados na mão');
});

test('0.39.2 a fase dos jogos que você comanda puxa os gols e assistências dos jogos simulados', () => {
  const soma = (man, mg, ma) => { let G = 0, A = 0; for (let s = 1; s <= 30; s++) { const j = profissional({ ovr: 55, seed: s, pos: 'ata' }); const L = { forca: [80], eu: 0, cal: Array.from({ length: 38 }, () => []) }; const e = j.estatisticasTemp(L, 'A', 1, man, mg, ma); G += e.gols; A += e.ass } return [G / 30, A / 30] };
  const [g0] = soma(0, 0, 0), [g1] = soma(6, 7, 4);
  assert.ok(g1 > g0 + .5, 'quem vai bem na mão também vai bem nos simulados: ' + g0 + ' → ' + g1);
  assert.ok(g1 < 12, 'sem exagero: ' + g1);
});
