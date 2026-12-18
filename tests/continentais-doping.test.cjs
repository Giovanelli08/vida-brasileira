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
    globalThis.api={personagem:()=>P,carregar:p=>{P=migrate(p)},Q,year,ageUp,executarAcao,renderFut,renderSheet,CLUBES,CLUBES_2027,ORDEM_CLUBES,CLUBES_EXT,ligaFut,serieDe,forcaClube,novaLiga,jogarRodada,classificar,
      rodadasRestantes,calendario,decisaoNaLiga,resolverChute,resolverChuteMira,resolverDefesaPenalti,resolverArbitro,TONS_ARB,ESTILOS_CHUTE,cobrarBolaParada,conversaArbitro,partidaDecisiva,anoFutebol,assinarContrato,
      iniciarTalento,fazerPeneira,entrarBase,exigeBase,valorMercado,salarioFut,categoriaDe,gerarOfertas,mostrarOfertas,aposentarFut,convocacao,copaDoMundo,lesionar,sortearLesao,naFut,proFut,clubeFut,
      escolherPeneira,trabalhoComum,novoFut,fecharDivisoes,temporadaPro,marcosFama:typeof marcosFama==='function'?marcosFama:null,ganharSeguidores,totalSeg,gerarPropostas,occ,bloqueioMudanca,
      torneioContinental,definirVagas,camposContinentais,sortearGrupos,simularCampoAuto,vagasPadrao,rankSul,empateAuto,CLUBES_SUL,NACOES,SUBSTANCIAS,usarDoping,pararDoping,exameDoping,flagrado,baixaSuspensao,riscoDoping,abrirDoping,dopAtivo,gerarOfertas,fimDeTemporada,setPausa:v=>{pausaFila=v},setFrente:v=>{frenteFila=v},dlg,next,ask,eventoFut,EVENTOS_FUT,LANCES,efLance,fimDeTemporada,jogoCategoria,renderPolitica,ACTS,CARR,migrate,income,remuneracaoCent,mostrarResultado};`);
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

const rodar = (j, max = 1500) => { for (let g = 0; g < max && j.Q.length; g++) { const b = j.mc().find(x => !x.disabled && !/nova vida/i.test(x.textContent)); if (!b) break; b.onclick(); } };
const prof = (o = {}) => { const j = profissional({ age: 25, ovr: 76, clube: 'fla', ...o }); const f = j.personagem().fut; f.temp = { ano: j.year() - 1, falta: 0 }; return j; };

test('0.32 campos: Libertadores e Sul-Americana têm 32 clubes, sem repetição, com a distribuição de países', () => {
  const j = jogo();
  const br = j.vagasPadrao();
  for (let i = 0; i < 20; i++) {
    const k = j.camposContinentais(br, null, {});
    assert.equal(k.lib.length, 32); assert.equal(k.sula.length, 32);
    const nomes = [...k.lib, ...k.sula].map(t => t.n);
    assert.equal(new Set(nomes).size, 64, 'nenhum clube nos dois torneios');
    assert.equal(k.lib.filter(t => t.pais === 'Brasil').length >= 5, true);
    assert.ok(k.lib.filter(t => t.pais === 'Argentina').length >= 5);
  }
});

test('0.32 sorteio: 8 grupos de 4, potes por força e países separados', () => {
  const j = jogo();
  const k = j.camposContinentais(j.vagasPadrao(), null, {});
  const gs = j.sortearGrupos(k.lib);
  assert.equal(gs.length, 8);
  assert.ok(gs.every(g => g.length === 4));
  assert.equal(new Set(gs.flat().map(t => t.n)).size, 32);
  const top = [...k.lib].sort((a, b) => b.f - a.f).slice(0, 8);
  assert.equal(new Set(top.map(t => gs.findIndex(g => g.includes(t)))).size, 8, 'os 8 cabeças de chave ficam em grupos diferentes');
  const r = j.simularCampoAuto(k.lib);
  assert.equal(r.venc.length, 8); assert.equal(r.seg.length, 8); assert.equal(r.terc.length, 8);
  assert.equal(new Set([...r.venc, ...r.seg, ...r.terc].map(t => t.n)).size, 24);
});

test('0.32 vagas: G4 direto, 5º e 6º na prévia, 7º ao 12º na Sul-Americana e a Copa do Brasil abre vaga', () => {
  const j = prof();
  const p = j.personagem(), f = p.fut, ids = j.ORDEM_CLUBES.A.slice();
  const cena = (pos, copaEu = false, serie = 'A', oB = j.ORDEM_CLUBES.B) => {
    const oA = ids.filter(x => x !== 'fla'); oA.splice(pos - 1, 0, 'fla');
    const t = { ano: 2027, copaTitulo: copaEu, copaId: copaEu ? null : oB[0] };
    f.vaga = null; j.definirVagas(j.CLUBES.fla, serie, t, { oA, oB });
    return { vaga: f.vaga, t, br: f.vagasBR };
  };
  assert.deepEqual([1, 2, 3, 4].map(n => cena(n).vaga.comp + cena(n).vaga.previa), ['libfalse', 'libfalse', 'libfalse', 'libfalse']);
  assert.deepEqual([5, 6].map(n => { const v = cena(n).vaga; return v.comp + v.previa }), ['libtrue', 'libtrue']);
  for (let n = 7; n <= 12; n++) assert.equal(cena(n).vaga.comp, 'sula', n + 'º');
  assert.equal(cena(13).vaga, null);
  assert.equal(cena(10, true).vaga.comp, 'lib'); assert.match(cena(10, true).t.vagaTxt, /Copa do Brasil/);
  assert.equal(cena(18, true).vaga.previa, false);
  const c = cena(2); assert.equal(c.br.lib.length, 5); assert.equal(c.br.previa.length, 2); assert.equal(c.br.sula.length, 6);
  assert.equal(new Set([...c.br.lib, ...c.br.previa, ...c.br.sula]).size, 13);
  assert.equal(cena(1).vaga.ano, 2028);
});

test('0.32 ida e volta: o placar agregado decide a classificação', () => {
  let vence = 0, n = 60;
  for (let i = 0; i < n; i++) {
    const j = profissional({ age: 26, ovr: 85, seed: 700 + i });
    let fim = null;
    j.partidaDecisiva({ titulo: 'Volta', texto: 'x', meu: 'A', adv: 'B', meuF: 85, advF: 60, mata: true, agg: [0, 3], peso: 1, lances: 3 }, r => { fim = r; });
    j.clicar(/simular/i); for (let g = 0; g < 30 && !fim; g++) j.mc().find(x => !x.disabled).onclick();
    assert.ok(fim);
    assert.equal(fim.vence, fim.gm > fim.ga + 3 || (fim.gm === fim.ga + 3 && !!fim.penaltis && fim.vence));
    if (fim.vence) vence++;
  }
  assert.ok(vence < n * .6, 'perder por 0x3 em casa raramente vira: ' + vence + '/' + n);
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const j = profissional({ age: 26, ovr: 85, seed: 900 + i });
    let fim = null;
    j.partidaDecisiva({ titulo: 'Volta', texto: 'x', meu: 'A', adv: 'B', meuF: 85, advF: 60, mata: true, agg: [3, 0], peso: 1, lances: 3 }, r => { fim = r; });
    j.clicar(/simular/i); for (let g = 0; g < 30 && !fim; g++) j.mc().find(x => !x.disabled).onclick();
    if (fim.vence) ok++;
  }
  assert.ok(ok > n * .8, 'vencer a ida por 3x0 garante quase sempre: ' + ok + '/' + n);
});

test('0.32 torneios completos: Libertadores direta, com prévia e Sul-Americana sempre terminam com campeão e resumo', () => {
  const vistos = { campeao: 0, texto: new Set() };
  for (const [vaga, nome] of [[{ comp: 'lib', previa: false }, /Libertadores/], [{ comp: 'lib', previa: true }, /Libertadores|Sul-Americana/], [{ comp: 'sula', previa: false }, /Sul-Americana/]]) {
    for (let seed = 1; seed <= 14; seed++) {
      const j = prof({ seed: seed * 53, ovr: 60 + seed * 2 });
      let res = null;
      j.torneioContinental(vaga, r => { res = r; });
      rodar(j);
      assert.ok(res, 'terminou: ' + JSON.stringify(vaga) + ' seed ' + seed);
      assert.match(res.texto, nome);
      assert.equal(typeof res.campeao, 'boolean');
      if (res.campeao) vistos.campeao++;
      vistos.texto.add(res.texto.replace(/\(campeão: .*\)/, '').replace(/\d/g, ''));
      assert.ok(j.personagem().fut.contHist.length >= 1);
    }
  }
  assert.ok(vistos.texto.size >= 4, 'resultados variados: ' + [...vistos.texto].join(' | '));
});

test('0.32 fase de grupos: sorteio, tabela, quem cai em 3º na Libertadores vai à Sul-Americana', () => {
  let tabela = false, sorteio = false, terceiro = false;
  for (let seed = 1; seed <= 40 && !(tabela && sorteio && terceiro); seed++) {
    const j = prof({ seed: seed * 29, ovr: 55 + (seed % 6) * 4 });
    let res = null; j.torneioContinental({ comp: 'lib', previa: false }, r => { res = r; });
    for (let g = 0; g < 1500 && j.Q.length; g++) {
      const t = j.texto();
      if (/Sorteio · Libertadores/.test(t)) sorteio = true;
      if (/Grupo [A-H]/.test(t) && /1º .* pts/.test(t)) tabela = true;
      if (/Terceiro lugar: o clube cai/.test(t)) terceiro = true;
      const b = j.mc().find(x => !x.disabled); if (!b) break; b.onclick();
    }
    assert.ok(res);
    if (terceiro) assert.match(res.texto, /Sul-Americana/);
  }
  assert.ok(sorteio && tabela, 'sorteio e tabela apareceram');
});

test('0.32 temporadas seguidas: a tabela da Série A abre vaga e o clube joga a competição no ano seguinte', () => {
  let jogou = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const j = profissional({ age: 24, ovr: 82, clube: 'fla', seed: seed * 41 });
    const p = j.personagem(), f = p.fut;
    for (let a = 0; a < 7 && f.nivel === 'pro'; a++) {
      p.age++; f.anoFeito = 0; f.lesao = null; j.anoFutebol(); rodar(j);
      for (const h of (f.contHist || [])) jogou.add(h.comp);
    }
  }
  assert.ok(jogou.has('lib'), 'jogou Libertadores: ' + [...jogou]);
});

test('0.32 doping: dá muito nível, custa caro e o risco cresce com fama, tempo e jogos grandes', () => {
  const j = prof({ ovr: 70 });
  const p = j.personagem(), f = p.fut; p.caixaCent = 500000000; f.fama = 20;
  const antes = f.ovr;
  assert.equal(j.usarDoping('anab'), true);
  assert.equal(f.ovr, antes + 4);
  assert.equal(j.dopAtivo(), true);
  assert.equal(j.usarDoping('epo'), false, 'uma substância por vez');
  const r0 = j.riscoDoping(); f.fama = 80; const r1 = j.riscoDoping(); f.dop.anos = 3; const r2 = j.riscoDoping(); f.dop.flag = true; const r3 = j.riscoDoping();
  assert.ok(r0 < r1 && r1 < r2 && r2 < r3 && r3 <= .92, [r0, r1, r2, r3].join(' < '));
  f.dop.mascara = true; assert.ok(j.riscoDoping() < r3);
  j.pararDoping(); assert.equal(j.dopAtivo(), false); assert.ok(f.ovr < antes + 4 && f.ovr >= antes, 'perde parte do ganho');
  p.caixaCent = 10000; assert.equal(j.usarDoping('coq'), false, 'sem dinheiro');
});

test('0.32 doping: positivo suspende, derruba nível e fama, rescinde com pena longa e bloqueia propostas', () => {
  const j = prof({ ovr: 78, seed: 12 });
  const p = j.personagem(), f = p.fut; p.caixaCent = 500000000; f.fama = 90; f.moral = 80;
  j.usarDoping('coq');
  const ovrDopado = f.ovr;
  f.dop.anos = 8; f.dop.flag = true;
  let seguiu = false; j.flagrado(() => { seguiu = true; });
  assert.match(j.texto(), /POSITIVO/);
  j.clicar(/Aceitar a punição/);
  assert.ok(f.suspenso && f.suspenso.restam >= 4, 'coquetel: quatro temporadas');
  assert.equal(j.dopAtivo(), false);
  assert.ok(f.ovr < ovrDopado - 4, 'perde o ganho do doping');
  assert.ok(f.fama < 90 && f.moral < 80);
  assert.equal(f.clube, null, 'pena longa rescinde o contrato');
  assert.equal(j.gerarOfertas(3).length, 0, 'ninguém contrata durante a pena');
  assert.equal(f.dopPunicoes, 1);
});

test('0.32 doping: pena curta mantém o contrato, a temporada é perdida e a suspensão termina sozinha', () => {
  const j = prof({ ovr: 78, seed: 31 });
  const p = j.personagem(), f = p.fut; p.caixaCent = 500000000; f.fama = 60;
  j.usarDoping('estim'); f.dop.anos = 10; f.dop.flag = true;
  j.flagrado(() => {}); j.clicar(/Aceitar a punição/);
  assert.equal(f.suspenso.restam, 1);
  assert.ok(f.clube, 'um ano de pena: o clube mantém o contrato');
  p.age++; f.anoFeito = 0; f.lesao = null; j.anoFutebol(); rodar(j);
  assert.equal(f.suspenso, null, 'cumpriu a temporada de suspensão');
  assert.equal(f.ult.jogos, 0, 'não jogou nada na temporada da pena');
});

test('0.32 doping: advogado pode reduzir a pena, reincidente leva o dobro, e é possível pegar sem jogar de novo', () => {
  const reduziu = [], iguais = [];
  for (let seed = 1; seed <= 40; seed++) {
    const j = prof({ ovr: 74, seed: seed * 7 }); const p = j.personagem(), f = p.fut; p.caixaCent = 900000000; f.fama = 50;
    j.usarDoping('anab'); f.dop.anos = 9; f.dop.flag = true;
    j.flagrado(() => {}); j.clicar(/advogado/i);
    (f.suspenso.restam < 2 ? reduziu : iguais).push(1);
  }
  assert.ok(reduziu.length > 3 && iguais.length > 3, 'advogado às vezes funciona: ' + reduziu.length + '/' + (reduziu.length + iguais.length));
  const j = prof({ ovr: 74, seed: 3 }); const p = j.personagem(), f = p.fut; p.caixaCent = 900000000; f.dopPunicoes = 1; f.fama = 50;
  j.usarDoping('anab'); f.dop.anos = 9; f.dop.flag = true;
  j.flagrado(() => {}); j.clicar(/Aceitar a punição/);
  assert.ok(!f.suspenso || f.suspenso.restam >= 4 || f.nivel === 'aposentado', 'reincidência: pena dobrada ou banimento');
});

test('0.32 doping: a aba Futebol mostra o bloco e a ação abre as substâncias', () => {
  const j = prof({ ovr: 74, seed: 8 }); const p = j.personagem(); p.caixaCent = 900000000;
  assert.equal(j.executarAcao('fut:doping'), true);
  assert.match(j.texto(), /Substância proibida/);
  assert.ok(j.botoes().some(b => /Coquetel/.test(b)) && j.botoes().some(b => /Estimulante/.test(b)));
  j.clicar(/Estimulante/);
  assert.equal(j.dopAtivo(), true);
  assert.equal(j.executarAcao('fut:mascarar'), true); assert.equal(p.fut.dop.mascara, true);
  assert.equal(j.executarAcao('fut:parar'), true); assert.equal(j.dopAtivo(), false);
});
